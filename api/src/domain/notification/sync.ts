import { MomentoNotificacao, TipoNotificacao, type Prisma } from "@prisma/client";
import { chargeDateForInstallmentNumber } from "../card/billing-cycle.js";
import {
  fixedExpenseAmount,
  fixedExpenseIsPaidForPeriod,
  fixedExpenseOccurrenceDatesForPeriod,
  invoiceDueDate,
  recurringOccurrenceDatesForPeriod,
} from "../finance/finance-period-helpers.js";
import { getMonthRange, startOfDay } from "../finance/financial-period.js";
import { invoiceEffectiveAmount } from "../invoice/index.js";
import { moneyAmount, toMoneyDecimal } from "../money.js";
import { getUserFinancialPeriod } from "../user/preferences.js";
import { prisma } from "../../infrastructure/prisma/client.js";

export type NotificationRecursoTipo =
  | "income"
  | "fixed_expense"
  | "invoice"
  | "installment"
  | "debt";

export type NotificationCandidate = {
  tipo: TipoNotificacao;
  momento: MomentoNotificacao;
  titulo: string;
  mensagem: string;
  recursoTipo: NotificationRecursoTipo;
  recursoId: string;
  dataReferencia: Date;
  valor: number;
  href: string;
};

const moneyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatMoney(value: number) {
  return moneyFormatter.format(value);
}

function sameCalendarDay(left: Date, right: Date) {
  return startOfDay(left).getTime() === startOfDay(right).getTime();
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return startOfDay(next);
}

function clampDay(year: number, monthIndex: number, day: number) {
  return Math.min(day, new Date(year, monthIndex + 1, 0).getDate());
}

function paymentCopy(momento: MomentoNotificacao, label: string, valor: number) {
  const amount = formatMoney(valor);
  if (momento === MomentoNotificacao.ANTECIPADO) {
    return {
      titulo: "Pagamento amanhã",
      mensagem: `Pagamento amanhã: ${label} — ${amount}`,
    };
  }
  return {
    titulo: "Vence hoje",
    mensagem: `Vence hoje: ${label} — ${amount}`,
  };
}

function receiptCopy(label: string, valor: number) {
  const amount = formatMoney(valor);
  return {
    titulo: "Recebimento hoje",
    mensagem: `Recebimento hoje: ${label} — ${amount}`,
  };
}

function hrefFor(recursoTipo: NotificationRecursoTipo) {
  switch (recursoTipo) {
    case "income":
      return "/incomes";
    case "fixed_expense":
      return "/fixed";
    case "invoice":
      return "/invoices";
    case "installment":
      return "/installments";
    case "debt":
      return "/debts";
  }
}

function pushPayment(
  candidates: NotificationCandidate[],
  momento: MomentoNotificacao,
  params: {
    label: string;
    valor: number;
    recursoTipo: Exclude<NotificationRecursoTipo, "income">;
    recursoId: string;
    dataReferencia: Date;
  }
) {
  const copy = paymentCopy(momento, params.label, params.valor);
  candidates.push({
    tipo: TipoNotificacao.PAGAMENTO,
    momento,
    titulo: copy.titulo,
    mensagem: copy.mensagem,
    recursoTipo: params.recursoTipo,
    recursoId: params.recursoId,
    dataReferencia: params.dataReferencia,
    valor: params.valor,
    href: hrefFor(params.recursoTipo),
  });
}

function debtDueOnDay(
  debt: {
    id: string;
    descricao: string;
    valor: number;
    recorrente: boolean;
    data: Date;
    dataFim: Date | null;
    diaVencimento: number | null;
    pago: boolean;
    pagamentos: Array<{ mes: number; ano: number; pago: boolean }>;
  },
  day: Date
): boolean {
  if (!debt.recorrente) {
    if (debt.pago) return false;
    return sameCalendarDay(debt.data, day);
  }

  if (startOfDay(debt.data) > day) return false;
  if (debt.dataFim && startOfDay(debt.dataFim) < day) return false;

  const dueDay = debt.diaVencimento ?? debt.data.getDate();
  const clamped = clampDay(day.getFullYear(), day.getMonth(), dueDay);
  if (day.getDate() !== clamped) return false;

  const paid = debt.pagamentos.some(
    (payment) => payment.pago && payment.mes === day.getMonth() + 1 && payment.ano === day.getFullYear()
  );
  return !paid;
}

function incomeOccursOnDay(
  income: {
    recorrente: boolean;
    tipoRecorrencia: string;
    diaRecorrencia: number | null;
    mesRecorrencia: number | null;
    data: Date;
    dataFim: Date | null;
  },
  day: Date
) {
  const dayMonth = getMonthRange(day);
  if (!income.recorrente) {
    return sameCalendarDay(income.data, day);
  }

  return recurringOccurrenceDatesForPeriod(
    {
      tipoRecorrencia: income.tipoRecorrencia,
      diaRecorrencia: income.diaRecorrencia,
      mesRecorrencia: income.mesRecorrencia,
      data: income.data,
    },
    dayMonth
  )
    .filter((date) => !income.dataFim || startOfDay(date) <= startOfDay(income.dataFim))
    .some((date) => sameCalendarDay(date, day));
}

/**
 * RN-160 – RN-164: collect payment/receipt notification candidates for today and tomorrow.
 * Débitos: ANTECIPADO (D-1) + NO_DIA (D0). Recebimentos: only NO_DIA (D0).
 */
export async function collectNotificationCandidates(
  userId: string,
  referenceDate = new Date()
): Promise<NotificationCandidate[]> {
  const today = startOfDay(referenceDate);
  const tomorrow = addDays(today, 1);
  const rangeStart = today;
  const rangeEnd = tomorrow;

  const months = [
    { month: today.getMonth() + 1, year: today.getFullYear() },
    { month: tomorrow.getMonth() + 1, year: tomorrow.getFullYear() },
  ].filter(
    (entry, index, list) =>
      list.findIndex((other) => other.month === entry.month && other.year === entry.year) === index
  );

  const [incomes, fixedExpenses, installments, invoices, debts, todayPeriod, tomorrowPeriod] =
    await Promise.all([
      prisma.entrada.findMany({
        where: {
          usuarioId: userId,
          OR: [
            {
              recorrente: true,
              data: { lte: rangeEnd },
              OR: [{ dataFim: null }, { dataFim: { gte: rangeStart } }],
            },
            { recorrente: false, data: { gte: rangeStart, lte: rangeEnd } },
          ],
        },
      }),
      prisma.despesaFixa.findMany({
        where: { usuarioId: userId, ativo: true },
        include: { pagamentos: true },
      }),
      prisma.compraParcelada.findMany({
        where: { usuarioId: userId, formaPagamento: "DINHEIRO" },
        include: { pagamentos: true },
      }),
      prisma.faturaCartao.findMany({
        where: {
          usuarioId: userId,
          status: { not: "PAGA" },
          OR: months.map(({ month, year }) => ({ mes: month, ano: year })),
        },
        include: { cartao: true },
      }),
      prisma.divida.findMany({
        where: { usuarioId: userId },
        include: { pagamentos: true },
      }),
      getUserFinancialPeriod(userId, today),
      getUserFinancialPeriod(userId, tomorrow),
    ]);

  const candidates: NotificationCandidate[] = [];

  const evaluateDay = (day: Date, momento: MomentoNotificacao, includeReceipts: boolean) => {
    const periodInfo = sameCalendarDay(day, today) ? todayPeriod : tomorrowPeriod;
    const dayMonth = getMonthRange(day);

    if (includeReceipts) {
      for (const income of incomes) {
        if (!incomeOccursOnDay(income, day)) continue;

        const valor = moneyAmount(income.valor);
        const copy = receiptCopy(income.descricao, valor);
        candidates.push({
          tipo: TipoNotificacao.RECEBIMENTO,
          momento: MomentoNotificacao.NO_DIA,
          titulo: copy.titulo,
          mensagem: copy.mensagem,
          recursoTipo: "income",
          recursoId: income.id,
          dataReferencia: day,
          valor,
          href: hrefFor("income"),
        });
      }
    }

    for (const expense of fixedExpenses) {
      if (fixedExpenseIsPaidForPeriod(expense, periodInfo.paymentKey)) continue;
      const occurs = fixedExpenseOccurrenceDatesForPeriod(expense, dayMonth).some((date) =>
        sameCalendarDay(date, day)
      );
      if (!occurs) continue;

      pushPayment(candidates, momento, {
        label: expense.descricao,
        valor: fixedExpenseAmount(expense),
        recursoTipo: "fixed_expense",
        recursoId: expense.id,
        dataReferencia: day,
      });
    }

    for (const installment of installments) {
      for (
        let installmentNumber = installment.parcelaInicial;
        installmentNumber <= installment.quantidadeParcelas;
        installmentNumber += 1
      ) {
        const pago = installment.pagamentos.some(
          (payment) => payment.numeroParcela === installmentNumber && payment.pago
        );
        if (pago) continue;

        const chargeDate = chargeDateForInstallmentNumber(
          installment.dataInicio,
          installment.parcelaInicial,
          installmentNumber
        );
        if (!sameCalendarDay(chargeDate, day)) continue;

        pushPayment(candidates, momento, {
          label: `${installment.descricao} (${installmentNumber}/${installment.quantidadeParcelas})`,
          valor: moneyAmount(installment.valorParcela),
          recursoTipo: "installment",
          recursoId: `${installment.id}:${installmentNumber}`,
          dataReferencia: day,
        });
      }
    }

    for (const invoice of invoices) {
      const due = invoiceDueDate(invoice);
      if (!sameCalendarDay(due, day)) continue;

      pushPayment(candidates, momento, {
        label: `Fatura ${invoice.cartao.nome}`,
        valor: invoiceEffectiveAmount(invoice),
        recursoTipo: "invoice",
        recursoId: invoice.id,
        dataReferencia: day,
      });
    }

    for (const debt of debts) {
      if (!debtDueOnDay(debt, day)) continue;
      pushPayment(candidates, momento, {
        label: debt.descricao,
        valor: moneyAmount(debt.valor),
        recursoTipo: "debt",
        recursoId: debt.id,
        dataReferencia: day,
      });
    }
  };

  evaluateDay(today, MomentoNotificacao.NO_DIA, true);
  evaluateDay(tomorrow, MomentoNotificacao.ANTECIPADO, false);

  return candidates;
}

export async function syncNotifications(userId: string, referenceDate = new Date()) {
  const candidates = await collectNotificationCandidates(userId, referenceDate);

  if (candidates.length === 0) {
    return { created: 0, candidates: 0, pushed: 0 };
  }

  const candidateKey = (row: {
    tipo: string;
    momento: string;
    recursoTipo: string;
    recursoId: string;
    dataReferencia: Date;
  }) => {
    const d = row.dataReferencia;
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return `${row.tipo}|${row.momento}|${row.recursoTipo}|${row.recursoId}|${day}`;
  };

  const existing = await prisma.notificacao.findMany({
    where: {
      usuarioId: userId,
      OR: candidates.map((candidate) => ({
        tipo: candidate.tipo,
        momento: candidate.momento,
        recursoTipo: candidate.recursoTipo,
        recursoId: candidate.recursoId,
        dataReferencia: candidate.dataReferencia,
      })),
    },
    select: {
      tipo: true,
      momento: true,
      recursoTipo: true,
      recursoId: true,
      dataReferencia: true,
    },
  });

  const existingKeys = new Set(existing.map(candidateKey));
  const freshCandidates = candidates.filter((candidate) => !existingKeys.has(candidateKey(candidate)));

  const rows: Prisma.NotificacaoCreateManyInput[] = candidates.map((candidate) => ({
    usuarioId: userId,
    tipo: candidate.tipo,
    momento: candidate.momento,
    titulo: candidate.titulo,
    mensagem: candidate.mensagem,
    recursoTipo: candidate.recursoTipo,
    recursoId: candidate.recursoId,
    dataReferencia: candidate.dataReferencia,
    valor: toMoneyDecimal(candidate.valor),
    href: candidate.href,
  }));

  const result = await prisma.notificacao.createMany({
    data: rows,
    skipDuplicates: true,
  });

  let pushed = 0;
  if (freshCandidates.length > 0) {
    const { sendPushToUser } = await import("../push/index.js");
    const pushResult = await sendPushToUser(userId, freshCandidates);
    pushed = pushResult.sent;
  }

  return { created: result.count, candidates: candidates.length, pushed };
}

export async function listNotifications(
  userId: string,
  options: { unreadOnly?: boolean; includeDismissed?: boolean } = {}
) {
  await syncNotifications(userId);

  return prisma.notificacao.findMany({
    where: {
      usuarioId: userId,
      ...(options.includeDismissed ? {} : { dispensada: false }),
      ...(options.unreadOnly ? { lida: false } : {}),
    },
    orderBy: [{ lida: "asc" }, { dataReferencia: "asc" }, { criadoEm: "desc" }],
  });
}

export async function countUnreadNotifications(userId: string) {
  await syncNotifications(userId);

  return prisma.notificacao.count({
    where: {
      usuarioId: userId,
      lida: false,
      dispensada: false,
    },
  });
}

export async function markNotificationRead(userId: string, id: string) {
  const existing = await prisma.notificacao.findFirst({
    where: { id, usuarioId: userId },
  });
  if (!existing) return null;

  return prisma.notificacao.update({
    where: { id },
    data: { lida: true, lidaEm: new Date() },
  });
}

export async function markAllNotificationsRead(userId: string) {
  const result = await prisma.notificacao.updateMany({
    where: { usuarioId: userId, lida: false, dispensada: false },
    data: { lida: true, lidaEm: new Date() },
  });
  return result.count;
}

export async function dismissNotification(userId: string, id: string) {
  const existing = await prisma.notificacao.findFirst({
    where: { id, usuarioId: userId },
  });
  if (!existing) return null;

  return prisma.notificacao.update({
    where: { id },
    data: { dispensada: true, lida: true, lidaEm: existing.lidaEm ?? new Date() },
  });
}

/** Pure helpers exported for unit tests. */
export const notificationTestUtils = {
  formatMoney,
  paymentCopy,
  receiptCopy,
  debtDueOnDay,
  addDays,
  sameCalendarDay,
};
