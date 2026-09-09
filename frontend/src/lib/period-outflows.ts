import { chargeDateForInstallmentNumber, clampBillingDay } from "@finances/shared-types";

import { parseLocalDate } from "@/lib/form-dates";
import { getFinancialPeriodPaymentKey } from "@/lib/financial-period-payment";
import { formatMonthYear } from "@/lib/format";
import { getMonthRange, type DateRange } from "@/lib/income-receipts";
import { hrefForInvoice, hrefForTab } from "@/lib/navigation";
import { moneyAmount } from "@/lib/money";
import type { CompraParcelada, DespesaFixa, Divida, Fatura, Movimentacao, MovimentoPatrimonial } from "@/types/domain";

export type PeriodOutflowKind = "fixo" | "parcela" | "divida" | "fatura" | "avulso" | "aporte";

export type PeriodOutflowReceipt = {
  description: string;
  date: Date;
  amount: number;
  kind: PeriodOutflowKind;
  detailLabel?: string;
  paid: boolean;
  resourceId: string;
  href: string;
  categoriaId?: string | null;
  categoriaNome?: string | null;
  categoriaCor?: string | null;
};

export const PERIOD_OUTFLOW_KIND_LABEL: Record<PeriodOutflowKind, string> = {
  fixo: "Fixo",
  parcela: "Parcela cash/PIX",
  divida: "Dívida",
  fatura: "Fatura",
  avulso: "Avulso",
  aporte: "Aporte",
};

export const PERIOD_OUTFLOW_SECTION_ORDER: PeriodOutflowKind[] = [
  "fixo",
  "parcela",
  "divida",
  "fatura",
  "avulso",
  "aporte",
];

export const PERIOD_OUTFLOW_SECTION_TITLE: Record<PeriodOutflowKind, string> = {
  fixo: "Gastos fixos",
  parcela: "Parcelamentos",
  divida: "Dívidas",
  fatura: "Faturas",
  avulso: "Avulsos",
  aporte: "Aportes / investimentos",
};

export type PeriodOutflowSection = {
  kind: PeriodOutflowKind;
  title: string;
  receipts: PeriodOutflowReceipt[];
  total: number;
};

export function groupPeriodOutflowReceipts(receipts: PeriodOutflowReceipt[]): PeriodOutflowSection[] {
  return PERIOD_OUTFLOW_SECTION_ORDER.map((kind) => {
    const items = receipts.filter((receipt) => receipt.kind === kind);
    return {
      kind,
      title: PERIOD_OUTFLOW_SECTION_TITLE[kind],
      receipts: items,
      total: items.reduce((sum, receipt) => sum + receipt.amount, 0),
    };
  }).filter((section) => section.receipts.length > 0);
}

function hrefForOutflowKind(kind: PeriodOutflowKind, invoice?: Fatura) {
  if (kind === "aporte") {
    return "/patrimony";
  }

  if (kind === "fatura" && invoice) {
    return hrefForInvoice({
      invoiceId: invoice.id,
      month: invoice.mes,
      year: invoice.ano,
      cardId: invoice.cartaoId,
    });
  }

  if (kind === "aporte") {
    return "/patrimony";
  }

  const tabs = {
    fixo: "fixed",
    parcela: "installments",
    divida: "debts",
    fatura: "invoices",
    avulso: "transactions",
  } as const;

  return hrefForTab(tabs[kind]);
}

type RecurringRecord = {
  tipoRecorrencia?: string | null;
  diaRecorrencia: number;
  mesRecorrencia?: number | null;
  data: Date;
};

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function calendarDateOnOrBefore(date: Date, end: Date) {
  return startOfDay(date) <= startOfDay(end);
}

function isInRange(date: Date, range: DateRange) {
  const day = startOfDay(date);
  return day >= startOfDay(range.start) && day <= startOfDay(range.end);
}

function monthsBetween(start: Date, end: Date) {
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
}

function installmentNumberForMonth(dataInicio: Date, parcelaInicial: number, monthDate: Date) {
  return parcelaInicial + monthsBetween(dataInicio, monthDate);
}

function normalizedRecurrenceType(record: RecurringRecord, fallback = "MENSAL") {
  return record.tipoRecorrencia && record.tipoRecorrencia !== "NENHUMA"
    ? record.tipoRecorrencia
    : fallback;
}

function recurringDateForMonth(year: number, monthIndex: number, day: number) {
  return new Date(year, monthIndex, clampBillingDay(year, monthIndex, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: RecurringRecord, month: ReturnType<typeof getMonthRange>, fallback = "MENSAL") {
  const type = normalizedRecurrenceType(record, fallback);
  const startDate = startOfDay(record.data);

  if (type === "SEMANAL" || type === "WEEKLY") {
    const weekday = record.diaRecorrencia ?? startDate.getDay();
    const dates: Date[] = [];
    for (let cursor = new Date(month.start); cursor <= month.end; cursor.setDate(cursor.getDate() + 1)) {
      const day = startOfDay(cursor);
      if (day >= startDate && day.getDay() === weekday) {
        dates.push(new Date(day));
      }
    }
    return dates;
  }

  if (type === "QUINZENAL" || type === "BIWEEKLY") {
    const baseDay = record.diaRecorrencia ?? startDate.getDate();
    const year = month.start.getFullYear();
    const monthIndex = month.start.getMonth();
    const days = Array.from(new Set([baseDay, baseDay + 14].map((day) => clampBillingDay(year, monthIndex, day))));
    return days
      .map((day) => recurringDateForMonth(year, monthIndex, day))
      .filter((date) => date >= startDate);
  }

  if (type === "ANUAL" || type === "YEARLY") {
    const recurrenceMonth = record.mesRecorrencia ?? startDate.getMonth() + 1;
    if (recurrenceMonth !== month.start.getMonth() + 1) {
      return [];
    }
  }

  const recurrenceDay = record.diaRecorrencia ?? startDate.getDate();
  const date = recurringDateForMonth(month.start.getFullYear(), month.start.getMonth(), recurrenceDay);
  return date >= startDate ? [date] : [];
}

function recurringOccurrenceDatesForPeriod(record: RecurringRecord, period: DateRange, fallback = "MENSAL") {
  const dates: Date[] = [];
  let cursor = new Date(period.start.getFullYear(), period.start.getMonth(), 1);
  const endMonth = new Date(period.end.getFullYear(), period.end.getMonth(), 1);

  while (cursor <= endMonth) {
    dates.push(
      ...recurringOccurrenceDatesForMonth(record, getMonthRange(cursor), fallback).filter((date) =>
        isInRange(date, period)
      )
    );
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return dates;
}

function fixedExpenseAmount(expense: DespesaFixa) {
  return moneyAmount(expense.valor) * (1 + Math.abs(expense.margemVariacao) / 100);
}

function fixedExpenseOccurrenceDatesForPeriod(expense: DespesaFixa, period: DateRange) {
  const dataInicio = parseLocalDate(expense.dataInicio);
  if (!expense.ativo || !dataInicio || dataInicio > period.end) {
    return [];
  }

  const dataFim = expense.dataFim ? parseLocalDate(expense.dataFim) : null;
  if (dataFim && dataFim < period.start) {
    return [];
  }

  return recurringOccurrenceDatesForPeriod(
    {
      tipoRecorrencia: expense.tipoRecorrencia,
      diaRecorrencia: expense.diaRecorrencia ?? expense.diaVencimento,
      mesRecorrencia: expense.mesRecorrencia,
      data: dataInicio,
    },
    period
  ).filter((date) => !dataFim || calendarDateOnOrBefore(date, dataFim));
}

function invoiceIsDueInPeriod(invoice: Fatura, period: DateRange) {
  return isInRange(invoiceDueDate(invoice), period);
}

function invoiceEffectiveAmount(invoice: Fatura) {
  if (invoice.valorRealManual) {
    return moneyAmount(invoice.valorReal);
  }

  return moneyAmount(invoice.valorEsperado ?? invoice.valorReal);
}

function invoiceDueDate(invoice: Fatura) {
  return new Date(
    invoice.ano,
    invoice.mes - 1,
    clampBillingDay(invoice.ano, invoice.mes - 1, invoice.cartao.diaVencimento),
    12,
    0,
    0,
    0
  );
}

function invoiceRemainingForPeriod(
  invoice: Fatura,
  transactions: Movimentacao[],
  period: DateRange
) {
  if (invoice.status === "PAGA" || !invoiceIsDueInPeriod(invoice, period)) {
    return 0;
  }

  const effective = invoiceEffectiveAmount(invoice);
  const cardOutflows = transactions
    .filter(
      (transaction) =>
        transaction.tipo === "SAIDA" &&
        transaction.cartaoId === invoice.cartaoId &&
        isInRange(parseLocalDate(transaction.data) ?? new Date(transaction.data), period)
    )
    .reduce((total, transaction) => total + moneyAmount(transaction.valor), 0);

  return Math.max(0, effective - cardOutflows);
}

function invoicePeriodAmount(
  invoice: Fatura,
  transactions: Movimentacao[],
  period: DateRange
) {
  if (!invoiceIsDueInPeriod(invoice, period)) {
    return 0;
  }

  if (invoice.status === "PAGA") {
    return invoiceEffectiveAmount(invoice);
  }

  return invoiceRemainingForPeriod(invoice, transactions, period);
}

function debtDueDateInPeriod(debt: Divida, periodo?: { inicio: string } | null) {
  if (!debt.recorrente) {
    return parseLocalDate(debt.data) ?? new Date(debt.data);
  }

  const { mes, ano } = getFinancialPeriodPaymentKey(periodo);
  const anchor = parseLocalDate(debt.data);
  const day = debt.diaVencimento ?? anchor?.getDate() ?? 1;
  return new Date(ano, mes - 1, clampBillingDay(ano, mes - 1, day), 12, 0, 0, 0);
}

function debtIsInPeriod(debt: Divida, period: DateRange) {
  if (debt.pago) {
    return false;
  }

  const data = parseLocalDate(debt.data);
  if (!data) {
    return false;
  }

  if (!debt.recorrente) {
    return isInRange(data, period);
  }

  const dataFim = debt.dataFim ? parseLocalDate(debt.dataFim) : null;
  return data <= period.end && (!dataFim || dataFim >= period.start);
}

function fixedExpenseIsPaidForPeriod(
  expense: DespesaFixa,
  periodo?: { inicio: string } | null
) {
  const { mes, ano } = getFinancialPeriodPaymentKey(periodo);
  return Boolean(
    expense.pagamentos?.some((payment) => payment.mes === mes && payment.ano === ano && payment.pago)
  );
}

function cashInstallmentReceipts(
  installments: CompraParcelada[],
  period: DateRange
): PeriodOutflowReceipt[] {
  const receipts: PeriodOutflowReceipt[] = [];

  for (const installment of installments) {
    if (installment.formaPagamento === "CARTAO") {
      continue;
    }

    const dataInicio = parseLocalDate(installment.dataInicio);
    if (!dataInicio) {
      continue;
    }

    const installmentNumber = installmentNumberForMonth(dataInicio, installment.parcelaInicial, period.start);
    if (
      installmentNumber < installment.parcelaInicial ||
      installmentNumber > installment.quantidadeParcelas
    ) {
      continue;
    }

    const parcel = installment.parcelas?.find((item) => item.numero === installmentNumber);

    receipts.push({
      description: installment.descricao,
      date: chargeDateForInstallmentNumber(dataInicio, installment.parcelaInicial, installmentNumber),
      amount: moneyAmount(installment.valorParcela),
      kind: "parcela",
      detailLabel: `Parcela ${installmentNumber}/${installment.quantidadeParcelas}`,
      paid: Boolean(parcel?.pago),
      resourceId: installment.id,
      href: hrefForOutflowKind("parcela"),
      categoriaId: installment.categoriaId ?? installment.categoria?.id ?? null,
      categoriaNome: installment.categoria?.nome ?? null,
      categoriaCor: installment.categoria?.cor ?? null,
    });
  }

  return receipts;
}

export function buildPeriodOutflowReceipts(
  input: {
    fixedExpenses: DespesaFixa[];
    installments: CompraParcelada[];
    debts: Divida[];
    invoices: Fatura[];
    transactions: Movimentacao[];
    reserveMovements?: MovimentoPatrimonial[];
    period: DateRange;
    periodo?: { inicio: string } | null;
    plannedReserveContribution?: number;
    plannedInvestmentContribution?: number;
  }
): PeriodOutflowReceipt[] {
  const receipts: PeriodOutflowReceipt[] = [];
  const reserveMovements = input.reserveMovements ?? [];
  const aporteMovements = reserveMovements.filter(
    (movement) =>
      movement.tipo === "APORTE" &&
      (movement.escopo === "RESERVA_EMERGENCIA" || movement.escopo === "OUTRO_INVESTIMENTO")
  );
  const aporteAmount = aporteMovements.reduce((sum, movement) => {
    const date = parseLocalDate(movement.data);
    if (!date || !isInRange(date, input.period)) {
      return sum;
    }
    return sum + moneyAmount(movement.valor);
  }, 0);
  const reserveExpenses = input.fixedExpenses.filter((expense) => expense.reservaEmergencia);
  const skipPaidReservePlan =
    aporteAmount > 0 &&
    reserveExpenses.length > 0 &&
    reserveExpenses.every((expense) => fixedExpenseIsPaidForPeriod(expense, input.periodo));

  for (const expense of input.fixedExpenses) {
    if (skipPaidReservePlan && expense.reservaEmergencia) {
      continue;
    }

    const amount = fixedExpenseAmount(expense);
    const paid = fixedExpenseIsPaidForPeriod(expense, input.periodo);
    for (const date of fixedExpenseOccurrenceDatesForPeriod(expense, input.period)) {
      receipts.push({
        description: expense.descricao,
        date,
        amount,
        kind: "fixo",
        paid,
        resourceId: expense.id,
        href: hrefForOutflowKind("fixo"),
        categoriaId: expense.categoriaId ?? expense.categoria?.id ?? null,
        categoriaNome: expense.categoria?.nome ?? null,
        categoriaCor: expense.categoria?.cor ?? null,
      });
    }
  }

  receipts.push(...cashInstallmentReceipts(input.installments, input.period));

  for (const debt of input.debts) {
    if (!debtIsInPeriod(debt, input.period)) {
      continue;
    }

    receipts.push({
      description: debt.descricao,
      date: debtDueDateInPeriod(debt, input.periodo),
      amount: moneyAmount(debt.valor),
      kind: "divida",
      paid: Boolean(debt.pago),
      resourceId: debt.id,
      href: hrefForOutflowKind("divida"),
      categoriaId: debt.categoriaId ?? debt.categoria?.id ?? null,
      categoriaNome: debt.categoria?.nome ?? null,
      categoriaCor: debt.categoria?.cor ?? null,
    });
  }

  for (const invoice of input.invoices) {
    const amount = invoicePeriodAmount(invoice, input.transactions, input.period);
    if (amount <= 0) {
      continue;
    }

    receipts.push({
      description: invoice.cartao.nome,
      date: invoiceDueDate(invoice),
      amount,
      kind: "fatura",
      detailLabel: `Fatura ${formatMonthYear(invoice.mes, invoice.ano)}`,
      paid: invoice.status === "PAGA",
      resourceId: invoice.id,
      href: hrefForOutflowKind("fatura", invoice),
      categoriaId: null,
      categoriaNome: "Faturas",
      categoriaCor: invoice.cartao.cor || "#6366f1",
    });
  }

  for (const transaction of input.transactions) {
    if (
      transaction.tipo !== "SAIDA" ||
      transaction.compraParceladaId ||
      transaction.cartaoId
    ) {
      continue;
    }

    const date = parseLocalDate(transaction.data);
    if (!date || !isInRange(date, input.period)) {
      continue;
    }

    receipts.push({
      description: transaction.descricao,
      date,
      amount: moneyAmount(transaction.valor),
      kind: "avulso",
      paid: true,
      resourceId: transaction.id,
      href: hrefForOutflowKind("avulso"),
      categoriaId: transaction.categoriaId ?? transaction.categoria?.id ?? null,
      categoriaNome: transaction.categoria?.nome ?? null,
      categoriaCor: transaction.categoria?.cor ?? null,
    });
  }

  let actualReserveAporte = 0;
  let actualInvestmentAporte = 0;

  for (const movement of aporteMovements) {
    const date = parseLocalDate(movement.data);
    if (!date || !isInRange(date, input.period)) {
      continue;
    }

    const amount = moneyAmount(movement.valor);
    if (movement.escopo === "OUTRO_INVESTIMENTO") {
      actualInvestmentAporte += amount;
    } else {
      actualReserveAporte += amount;
    }

    receipts.push({
      description: movement.descricao,
      date,
      amount,
      kind: "aporte",
      detailLabel:
        movement.escopo === "OUTRO_INVESTIMENTO" ? "Investimento" : "Reserva de emergência",
      paid: true,
      resourceId: movement.id,
      href: hrefForOutflowKind("aporte"),
      categoriaId: null,
      categoriaNome:
        movement.escopo === "OUTRO_INVESTIMENTO" ? "Investimentos" : "Aportes / Reserva",
      categoriaCor: "#0f766e",
    });
  }

  const aporteDate = startOfDay(input.period.start);
  const plannedReserve = Math.max(0, (input.plannedReserveContribution ?? 0) - actualReserveAporte);
  if (plannedReserve > 0) {
    receipts.push({
      description: "Aporte da reserva de emergência",
      date: aporteDate,
      amount: plannedReserve,
      kind: "aporte",
      paid: false,
      resourceId: "aporte-reserva",
      href: "/patrimony?view=reserve",
    });
  }

  const plannedInvestments = Math.max(
    0,
    (input.plannedInvestmentContribution ?? 0) - actualInvestmentAporte
  );
  if (plannedInvestments > 0) {
    receipts.push({
      description: "Aporte de investimentos",
      date: aporteDate,
      amount: plannedInvestments,
      kind: "aporte",
      paid: false,
      resourceId: "aporte-investimentos",
      href: "/patrimony?view=investments",
    });
  }

  return receipts.sort(
    (left, right) =>
      left.date.getTime() - right.date.getTime() ||
      left.description.localeCompare(right.description, "pt-BR")
  );
}

export function totalOutflowsForPeriod(receipts: PeriodOutflowReceipt[]) {
  return receipts.reduce((sum, receipt) => sum + receipt.amount, 0);
}
