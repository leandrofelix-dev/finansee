import { prisma } from "../../infrastructure/prisma/client.js";
import { chargeDateForInstallmentNumber } from "../card/billing-cycle.js";
import { installmentDueDay, installmentPaymentLabel } from "../installment/index.js";
import { invoiceEffectiveAmount } from "../invoice/index.js";
import { moneyAmount } from "../money.js";
import { getUserFinancialPeriod } from "../user/preferences.js";
import {
  fixedExpenseAmountForPeriod,
  fixedExpenseIsPaidForPeriod,
  fixedExpenseOccurrenceDatesForPeriod,
  fixedExpensePaidAmountForPeriod,
  incomeAmountForPeriod,
  incomeAmountToDateForPeriod,
  incomeOccursOnDayInPeriod,
  invoiceIsDueInPeriod,
  invoiceRemainingForPeriod,
  iterateFinancialPeriods,
  fixedExpenseOccursOnDayInPeriod,
  fixedExpenseAmount as fixedExpenseEffectiveAmount,
  computeMiscAllowance,
} from "./finance-period-helpers.js";
import {
  calendarDateOnOrBefore,
  countDaysInPeriod,
  getFinancialPeriodRange,
  getMonthRange,
  getPeriodPaymentKey,
  isCalendarDateInPeriod,
  isCalendarDateOnOrBefore,
  isInRange,
  startOfDay,
  todayForPeriodView,
  type DateRange,
} from "./financial-period.js";
import { buildWorkflowSteps } from "./workflow.js";

export { startOfDay, getMonthRange, getFinancialPeriodRange } from "./financial-period.js";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

type MonthRange = {
  start: Date;
  end: Date;
};

type InvoiceRecord = {
  cartaoId: string;
  valorReal: number;
  valorEsperado: number | null;
  valorRealManual: boolean;
  status: string;
  mes: number;
  ano: number;
  cartao: { diaVencimento: number };
};

type TransactionRecord = {
  valor: Parameters<typeof moneyAmount>[0];
  tipo: string;
  data: Date;
  cartaoId: string | null;
  compraParceladaId: string | null;
  categoriaId: string | null;
};

type IncomeRecord = {
  valor: Parameters<typeof moneyAmount>[0];
  recorrente: boolean;
  tipoRecorrencia: string;
  diaRecorrencia: number | null;
  mesRecorrencia: number | null;
  quantidadeRecorrencias: number | null;
  data: Date;
  dataFim: Date | null;
};

type RecurringRecord = {
  tipoRecorrencia: string;
  diaRecorrencia: number | null;
  mesRecorrencia: number | null;
  data: Date;
};

type FixedExpenseRecord = {
  valor: number;
  margemVariacao: number;
  tipoRecorrencia: string;
  diaRecorrencia: number | null;
  mesRecorrencia: number | null;
  diaVencimento: number;
  dataInicio: Date;
  dataFim: Date | null;
  ativo: boolean;
  reservaEmergencia?: boolean;
  pagamentos?: Array<{
    pago: boolean;
    mes: number;
    ano: number;
  }>;
};

export type CategoryAllocation = {
  id: string;
  name: string;
  color: string;
  target: number;
  spent: number;
  committed: number;
  remaining: number | null;
  dailyAllowance: number | null;
  usage: number;
};

function clampDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

function monthsBetween(start: Date, end: Date) {
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth();
}

export function installmentNumberForMonth(
  dataInicio: Date,
  parcelaInicial: number,
  monthDate: Date
) {
  return parcelaInicial + monthsBetween(dataInicio, monthDate);
}

function isInMonth(date: Date, month: MonthRange) {
  return date >= month.start && date <= month.end;
}

function installmentPaidToDate(transactions: TransactionRecord[], today: Date) {
  return transactions
    .filter(
      (transaction) =>
        transaction.tipo === "SAIDA" &&
        transaction.compraParceladaId &&
        transaction.data <= today
    )
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
}

type CashInstallmentRecord = {
  id: string;
  formaPagamento: string;
  dataInicio: Date;
  parcelaInicial: number;
  valorParcela: Parameters<typeof moneyAmount>[0];
  pagamentos?: Array<{ numeroParcela: number; pago: boolean }>;
};

function nonInstallmentOutflowToDate(transactions: TransactionRecord[], today: Date) {
  return transactions
    .filter(
      (transaction) =>
        transaction.tipo === "SAIDA" &&
        !transaction.compraParceladaId &&
        !transaction.cartaoId &&
        isCalendarDateOnOrBefore(transaction.data, today)
    )
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
}

export function cashInstallmentPaidViaPagamentoToDate(
  installments: CashInstallmentRecord[],
  transactions: TransactionRecord[],
  period: DateRange,
  today: Date
) {
  const installmentIdsWithMovimentacao = new Set(
    transactions
      .filter(
        (transaction) =>
          transaction.tipo === "SAIDA" &&
          transaction.compraParceladaId &&
          transaction.data <= today
      )
      .map((transaction) => transaction.compraParceladaId as string)
  );

  return installments.reduce((total, installment) => {
    if (installment.formaPagamento !== "DINHEIRO") {
      return total;
    }

    return (
      total +
      (installment.pagamentos ?? []).reduce((sum, payment) => {
        if (!payment.pago) {
          return sum;
        }

        const chargeDate = chargeDateForInstallmentNumber(
          installment.dataInicio,
          installment.parcelaInicial,
          payment.numeroParcela
        );
        if (chargeDate > today || chargeDate < period.start || chargeDate > period.end) {
          return sum;
        }

        if (
          installmentIdsWithMovimentacao.has(installment.id) &&
          payment.numeroParcela === installment.parcelaInicial
        ) {
          return sum;
        }

        return sum + moneyAmount(installment.valorParcela);
      }, 0)
    );
  }, 0);
}

export function computeOutflowsToDate(params: {
  outflowToDate: number;
  fixedPaid: number;
  installments: CashInstallmentRecord[];
  transactions: TransactionRecord[];
  period: DateRange;
  today: Date;
}) {
  return (
    params.outflowToDate +
    params.fixedPaid +
    cashInstallmentPaidViaPagamentoToDate(
      params.installments,
      params.transactions,
      params.period,
      params.today
    )
  );
}

function invoiceRemainingForMonth(
  invoices: InvoiceRecord[],
  transactions: TransactionRecord[],
  month: MonthRange
) {
  return invoices
    .filter(
      (invoice) =>
        invoice.status !== "PAGA" &&
        invoice.mes === month.start.getMonth() + 1 &&
        invoice.ano === month.start.getFullYear()
    )
    .reduce((sum, invoice) => {
      const cardOutflows = transactions
        .filter(
          (transaction) =>
            transaction.tipo === "SAIDA" &&
            transaction.cartaoId === invoice.cartaoId &&
            isInMonth(transaction.data, month)
        )
        .reduce((total, transaction) => total + moneyAmount(transaction.valor), 0);

      return sum + Math.max(0, invoice.valorReal - cardOutflows);
    }, 0);
}

function normalizedRecurrenceType(record: RecurringRecord, fallback = "MENSAL") {
  return record.tipoRecorrencia && record.tipoRecorrencia !== "NENHUMA" ? record.tipoRecorrencia : fallback;
}

function recurringDateForMonth(year: number, month: number, day: number) {
  return new Date(year, month, clampDay(year, month, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: RecurringRecord, month: MonthRange, fallback = "MENSAL") {
  const type = normalizedRecurrenceType(record, fallback);
  const dates: Date[] = [];

  if (type === "SEMANAL") {
    const weekday = record.diaRecorrencia ?? record.data.getDay();
    for (let cursor = new Date(month.start); cursor <= month.end; cursor.setDate(cursor.getDate() + 1)) {
      const day = startOfDay(cursor);
      if (day >= startOfDay(record.data) && day.getDay() === weekday) {
        dates.push(new Date(day));
      }
    }
    return dates;
  }

  if (type === "QUINZENAL") {
    const baseDay = record.diaRecorrencia ?? record.data.getDate();
    const year = month.start.getFullYear();
    const monthIndex = month.start.getMonth();
    const days = Array.from(new Set([baseDay, baseDay + 14].map((day) => clampDay(year, monthIndex, day))));
    return days
      .map((day) => recurringDateForMonth(year, monthIndex, day))
      .filter((date) => date >= startOfDay(record.data));
  }

  if (type === "ANUAL") {
    const mesRecorrencia = record.mesRecorrencia ?? record.data.getMonth() + 1;
    if (mesRecorrencia !== month.start.getMonth() + 1) return [];
  }

  const diaRecorrencia = record.diaRecorrencia ?? record.data.getDate();
  const date = recurringDateForMonth(month.start.getFullYear(), month.start.getMonth(), diaRecorrencia);
  return date >= startOfDay(record.data) ? [date] : [];
}

function incomeOccurrenceDatesForMonth(income: IncomeRecord, month: MonthRange) {
  if (!income.recorrente) {
    return isInMonth(income.data, month) ? [startOfDay(income.data)] : [];
  }

  return recurringOccurrenceDatesForMonth(income, month).filter(
    (date) => !income.dataFim || calendarDateOnOrBefore(date, income.dataFim)
  );
}

function incomeAmountForMonth(income: IncomeRecord, month: MonthRange) {
  return moneyAmount(income.valor) * incomeOccurrenceDatesForMonth(income, month).length;
}

function incomeAmountToDate(income: IncomeRecord, month: MonthRange, today: Date) {
  return moneyAmount(income.valor) * incomeOccurrenceDatesForMonth(income, month).filter(
    (date) => startOfDay(date) <= today
  ).length;
}

function incomeOccursOnDay(income: IncomeRecord, day: Date) {
  return incomeOccurrenceDatesForMonth(income, getMonthRange(day)).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

function fixedExpenseOccurrenceDatesForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  if (!expense.ativo || expense.dataInicio > month.end || (expense.dataFim && expense.dataFim < month.start)) {
    return [];
  }

  return recurringOccurrenceDatesForMonth(
    {
      tipoRecorrencia: expense.tipoRecorrencia,
      diaRecorrencia: expense.diaRecorrencia ?? expense.diaVencimento,
      mesRecorrencia: expense.mesRecorrencia,
      data: expense.dataInicio,
    },
    month
  ).filter((date) => !expense.dataFim || calendarDateOnOrBefore(date, expense.dataFim));
}

function fixedExpenseAmount(expense: FixedExpenseRecord) {
  return moneyAmount(expense.valor) * (1 + Math.abs(expense.margemVariacao) / 100);
}

function fixedExpenseAmountForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  return fixedExpenseAmount(expense) * fixedExpenseOccurrenceDatesForMonth(expense, month).length;
}

function fixedExpenseIsPaidForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  return Boolean(
    expense.pagamentos?.some(
      (payment) =>
        payment.pago &&
        payment.mes === month.start.getMonth() + 1 &&
        payment.ano === month.start.getFullYear()
    )
  );
}

function fixedExpensePaidAmountForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  return fixedExpenseIsPaidForMonth(expense, month) ? fixedExpenseAmountForMonth(expense, month) : 0;
}

function fixedExpenseOccursOnDay(expense: FixedExpenseRecord, day: Date) {
  if (fixedExpenseIsPaidForMonth(expense, getMonthRange(day))) return false;

  return fixedExpenseOccurrenceDatesForMonth(expense, getMonthRange(day)).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

export async function getFinancialSnapshot(userId: string, referenceDate = new Date()) {
  const realToday = startOfDay(new Date());
  const { period, label: periodLabel, paymentKey, startDay } = await getUserFinancialPeriod(userId, referenceDate);
  const today = todayForPeriodView(period, realToday);
  const month = period;

  const [incomes, fixedExpenses, installments, rawTransactions, categories, allInvoices, debts] =
    await Promise.all([
      prisma.entrada.findMany({
        where: {
          usuarioId: userId,
          OR: [
            {
              recorrente: true,
              data: { lte: period.end },
              OR: [{ dataFim: null }, { dataFim: { gte: period.start } }],
            },
            { recorrente: false, data: { gte: period.start, lte: period.end } },
          ],
        },
        orderBy: { data: "asc" },
      }),
      prisma.despesaFixa.findMany({
        where: {
          usuarioId: userId,
          ativo: true,
          dataInicio: { lte: period.end },
          OR: [{ dataFim: null }, { dataFim: { gte: period.start } }],
        },
        include: {
          categoria: true,
          pagamentos: {
            where: {
              mes: paymentKey.month,
              ano: paymentKey.year,
            },
          },
        },
        orderBy: { diaVencimento: "asc" },
      }),
      prisma.compraParcelada.findMany({
        where: { usuarioId: userId },
        include: { cartao: true, categoria: true, pagamentos: true },
        orderBy: { dataInicio: "asc" },
      }),
      prisma.movimentacao.findMany({
        where: {
          usuarioId: userId,
          data: {
            gte: new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate() - 1),
            lte: new Date(
              period.end.getFullYear(),
              period.end.getMonth(),
              period.end.getDate() + 1,
              23,
              59,
              59,
              999
            ),
          },
        },
        include: { categoria: true, cartao: true },
        orderBy: { data: "desc" },
      }),
      prisma.categoria.findMany({ where: { usuarioId: userId }, orderBy: { nome: "asc" } }),
      prisma.faturaCartao.findMany({
        where: { usuarioId: userId },
        include: { cartao: true },
        orderBy: { valorReal: "desc" },
      }),
      prisma.divida.findMany({
        where: {
          usuarioId: userId,
          pago: false,
          OR: [
            { recorrente: true, data: { lte: period.end }, OR: [{ dataFim: null }, { dataFim: { gte: period.start } }] },
            { recorrente: false, data: { gte: period.start, lte: period.end } },
          ],
        },
        include: { categoria: true },
        orderBy: { data: "asc" },
      }),
    ]);

  const transactions = rawTransactions.filter((transaction) =>
    isCalendarDateInPeriod(transaction.data, period)
  );

  const invoices = allInvoices.filter((invoice) => invoiceIsDueInPeriod(invoice, period));

  const spendableIncome = incomes.reduce((sum, income) => sum + incomeAmountForPeriod(income, period), 0);
  const incomeToDate = incomes.reduce(
    (sum, income) => sum + incomeAmountToDateForPeriod(income, period, today),
    0
  );
  const incomeRemaining = Math.max(0, spendableIncome - incomeToDate);
  const fixedProjected = fixedExpenses.reduce(
    (sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period),
    0
  );
  const fixedPaid = fixedExpenses.reduce(
    (sum, expense) => sum + fixedExpensePaidAmountForPeriod(expense, period, paymentKey),
    0
  );
  const fixedRemaining = Math.max(0, fixedProjected - fixedPaid);

  const reserveExpenses = fixedExpenses.filter((expense) => expense.reservaEmergencia);
  const emergencyReserveAmount = reserveExpenses.reduce(
    (sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period),
    0
  );
  const emergencyReservePaid =
    emergencyReserveAmount > 0 &&
    reserveExpenses.every((expense) => fixedExpenseIsPaidForPeriod(expense, paymentKey));

  const periodInstallments = installments
    .map((installment) => ({
      ...installment,
      installmentNumber: installmentNumberForMonth(
        installment.dataInicio,
        installment.parcelaInicial,
        period.start
      ),
    }))
    .filter(
      (installment) =>
        installment.formaPagamento !== "CARTAO" && // cartão entra nas faturas, não aqui
        installment.installmentNumber >= installment.parcelaInicial &&
        installment.installmentNumber <= installment.quantidadeParcelas
    );
  const cashInstallmentProjected = periodInstallments.reduce(
    (sum, installment) => sum + moneyAmount(installment.valorParcela),
    0
  );
  const installmentProjected = cashInstallmentProjected;
  const monthlyDebts = debts.filter((debt) => {
    if (!debt.recorrente) {
      return debt.data >= period.start && debt.data <= period.end;
    }

    return debt.data <= period.end && (!debt.dataFim || debt.dataFim >= period.start);
  });
  const debtProjected = monthlyDebts.reduce((sum, debt) => sum + moneyAmount(debt.valor), 0);
  const outflowToDate = transactions
    .filter(
      (transaction) =>
        transaction.tipo === "SAIDA" && isCalendarDateOnOrBefore(transaction.data, today)
    )
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
  const outflowsToDate = computeOutflowsToDate({
    outflowToDate,
    fixedPaid,
    installments,
    transactions,
    period,
    today,
  });
  const inflowTransactions = transactions
    .filter((transaction) => transaction.tipo === "ENTRADA")
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
  const inflowTransactionsToDate = transactions
    .filter(
      (transaction) =>
        transaction.tipo === "ENTRADA" && isCalendarDateOnOrBefore(transaction.data, today)
    )
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
  const inflowTransactionsRemaining = Math.max(0, inflowTransactions - inflowTransactionsToDate);

  const installmentPaid = installmentPaidToDate(transactions, today);
  const remainingInstallment = Math.max(0, installmentProjected - installmentPaid);
  const invoiceProjected = invoiceRemainingForPeriod(invoices, transactions, period);
  const invoicesNeedingReal = invoices.filter(
    (invoice) =>
      invoice.status !== "PAGA" && !invoice.valorRealManual && invoiceIsDueInPeriod(invoice, period)
  ).length;

  const miscSpentToDate = nonInstallmentOutflowToDate(transactions, today);
  const miscOutflowInPeriod = transactions
    .filter(
      (transaction) =>
        transaction.tipo === "SAIDA" &&
        !transaction.compraParceladaId &&
        !transaction.cartaoId
    )
    .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
  const miscFutureInPeriod = Math.max(0, miscOutflowInPeriod - miscSpentToDate);
  const periodOutflows =
    fixedProjected +
    cashInstallmentProjected +
    debtProjected +
    invoiceProjected +
    miscOutflowInPeriod;
  const daysRemaining = Math.max(1, Math.ceil((period.end.getTime() - today.getTime()) / MS_PER_DAY));
  const periodDays = countDaysInPeriod(period);
  const { availableForMisc, miscDailyAllowance } = computeMiscAllowance({
    spendableIncome,
    fixedRemaining,
    remainingInstallment,
    debtProjected,
    invoiceProjected,
    miscOutflowInPeriod,
    inflowTransactions,
    periodDays,
  });
  const healthyDailySpend = miscDailyAllowance;

  const categoryAllocations: CategoryAllocation[] = categories.map((category) => {
    const directSpent = transactions
      .filter(
        (transaction) =>
          transaction.tipo === "SAIDA" &&
          transaction.categoriaId === category.id &&
          !transaction.compraParceladaId
      )
      .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
    const committedFixed = fixedExpenses
      .filter((expense) => expense.categoriaId === category.id)
      .reduce((sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period), 0);
    const committedInstallments = periodInstallments
      .filter((installment) => installment.categoriaId === category.id)
      .reduce((sum, installment) => sum + moneyAmount(installment.valorParcela), 0);
    const committedDebts = monthlyDebts
      .filter((debt) => debt.categoriaId === category.id)
      .reduce((sum, debt) => sum + moneyAmount(debt.valor), 0);
    const committed = committedFixed + committedInstallments + committedDebts;
    const spent = directSpent + committed;
    const target =
      category.limiteMaximo ?? (category.percentualAlocacao ? spendableIncome * (category.percentualAlocacao / 100) : 0);
    const remaining = target > 0 ? target - spent : null;

    return {
      id: category.id,
      name: category.nome,
      color: category.cor,
      target,
      spent,
      committed,
      remaining,
      dailyAllowance: remaining === null ? null : remaining / daysRemaining,
      usage: target > 0 ? Math.min(100, (spent / target) * 100) : 0,
    };
  });

  const balanceNow = incomeToDate + inflowTransactionsToDate - outflowToDate - fixedPaid;
  const projectedMonthEnd =
    balanceNow +
    incomeRemaining +
    inflowTransactionsRemaining -
    fixedRemaining -
    remainingInstallment -
    debtProjected -
    invoiceProjected -
    miscFutureInPeriod;

  const workflowSteps = buildWorkflowSteps({
    incomeToDate: incomeToDate + inflowTransactionsToDate,
    spendableIncome,
    emergencyReservePaid,
    emergencyReserveAmount,
    fixedRemaining,
    fixedPaid,
    fixedProjected,
    invoicesNeedingReal,
    invoiceProjected,
    miscSpentToDate,
    availableForMisc,
  });

  return {
    month,
    period,
    periodLabel,
    financialPeriodStartDay: startDay,
    paymentKey,
    daysRemaining,
    periodDays,
    spendableIncome,
    incomeToDate: incomeToDate + inflowTransactionsToDate,
    fixedProjected,
    fixedPaid,
    fixedRemaining,
    installmentProjected,
    remainingInstallment,
    debtProjected,
    invoiceProjected,
    outflowToDate,
    outflowsToDate,
    healthyDailySpend,
    availableForMisc,
    miscDailyAllowance,
    miscSpentToDate,
    periodOutflows,
    workflowSteps,
    balanceNow,
    projectedMonthEnd,
    categories,
    categoryAllocations,
    fixedExpenses,
    installments,
    monthlyInstallments: periodInstallments,
    monthlyDebts,
    transactions,
    invoices,
  };
}

export type MonthlyCashflowPoint = {
  month: string;
  income: number;
  expense: number;
};

function incomeForMonth(
  incomes: Awaited<ReturnType<typeof prisma.entrada.findMany>>,
  month: MonthRange
) {
  return incomes
    .reduce((sum, income) => sum + incomeAmountForMonth(income, month), 0);
}

function fixedForMonth(
  fixedExpenses: Awaited<ReturnType<typeof prisma.despesaFixa.findMany>>,
  month: MonthRange
) {
  return fixedExpenses
    .reduce((sum, expense) => sum + fixedExpenseAmountForMonth(expense, month), 0);
}

function installmentsForMonth(
  installments: Awaited<ReturnType<typeof prisma.compraParcelada.findMany>>,
  month: MonthRange
) {
  return installments
    .map((installment) => ({
      ...installment,
      installmentNumber: installmentNumberForMonth(
        installment.dataInicio,
        installment.parcelaInicial,
        month.start
      ),
    }))
    .filter(
      (installment) =>
        installment.formaPagamento !== "CARTAO" &&
        installment.installmentNumber >= installment.parcelaInicial &&
        installment.installmentNumber <= installment.quantidadeParcelas
    )
    .reduce((sum, installment) => sum + moneyAmount(installment.valorParcela), 0);
}

function debtsForMonth(
  debts: Awaited<ReturnType<typeof prisma.divida.findMany>>,
  month: MonthRange
) {
  return debts
    .filter((debt) => {
      if (!debt.recorrente) {
        return debt.data >= month.start && debt.data <= month.end;
      }

      return debt.data <= month.end && (!debt.dataFim || debt.dataFim >= month.start);
    })
    .reduce((sum, debt) => sum + moneyAmount(debt.valor), 0);
}

export async function getMonthlyCashflow(userId: string, periods = 12, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  const { startDay } = await getUserFinancialPeriod(userId, referenceDate);
  const [incomes, fixedExpenses, installments, transactions, debts, invoices] = await Promise.all([
    prisma.entrada.findMany({ where: { usuarioId: userId }, orderBy: { data: "asc" } }),
    prisma.despesaFixa.findMany({ where: { usuarioId: userId, ativo: true }, include: { categoria: true, pagamentos: true } }),
    prisma.compraParcelada.findMany({ where: { usuarioId: userId }, include: { cartao: true, categoria: true } }),
    prisma.movimentacao.findMany({ where: { usuarioId: userId }, orderBy: { data: "asc" } }),
    prisma.divida.findMany({ where: { usuarioId: userId, pago: false }, include: { categoria: true } }),
    prisma.faturaCartao.findMany({ where: { usuarioId: userId }, include: { cartao: true } }),
  ]);

  const formatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });
  const periodRanges = iterateFinancialPeriods(startDay, today, periods);
  const points: MonthlyCashflowPoint[] = periodRanges.map((period) => {
    const periodTransactions = transactions.filter((transaction) => isInRange(transaction.data, period));

    const income =
      incomes.reduce((sum, item) => sum + incomeAmountForPeriod(item, period), 0) +
      periodTransactions
        .filter((transaction) => transaction.tipo === "ENTRADA")
        .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);

    const nonInstallmentOutflow = periodTransactions
      .filter((transaction) => transaction.tipo === "SAIDA" && !transaction.compraParceladaId)
      .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);

    const periodInstallments = installments
      .map((installment) => ({
        ...installment,
        installmentNumber: installmentNumberForMonth(
          installment.dataInicio,
          installment.parcelaInicial,
          period.start
        ),
      }))
      .filter(
        (installment) =>
          installment.formaPagamento !== "CARTAO" &&
          installment.installmentNumber >= installment.parcelaInicial &&
          installment.installmentNumber <= installment.quantidadeParcelas
      )
      .reduce((sum, installment) => sum + moneyAmount(installment.valorParcela), 0);

    const fixedTotal = fixedExpenses.reduce(
      (sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period),
      0
    );

    const debtTotal = debts
      .filter((debt) => {
        if (!debt.recorrente) {
          return debt.data >= period.start && debt.data <= period.end;
        }
        return debt.data <= period.end && (!debt.dataFim || debt.dataFim >= period.start);
      })
      .reduce((sum, debt) => sum + moneyAmount(debt.valor), 0);

    const expense =
      nonInstallmentOutflow +
      periodInstallments +
      fixedTotal +
      debtTotal +
      invoiceRemainingForPeriod(invoices, periodTransactions, period);

    return {
      month: formatter.format(period.start),
      income,
      expense,
    };
  });

  return points;
}

export async function buildProjection(userId: string, targetDate: Date, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  const end = startOfDay(targetDate);
  if (end < today) {
    throw new Error("Target date must be today or in the future");
  }

  const snapshot = await getFinancialSnapshot(userId, referenceDate);
  const startDay = snapshot.financialPeriodStartDay;
  const rangeStart = snapshot.period.start;
  const [incomes, fixedExpenses, installments, transactions, debts, invoices] = await Promise.all([
    prisma.entrada.findMany({ where: { usuarioId: userId }, orderBy: { data: "asc" } }),
    prisma.despesaFixa.findMany({ where: { usuarioId: userId, ativo: true }, include: { categoria: true, pagamentos: true } }),
    prisma.compraParcelada.findMany({ where: { usuarioId: userId }, include: { cartao: true, categoria: true } }),
    prisma.movimentacao.findMany({
      where: { usuarioId: userId, data: { gte: rangeStart, lte: end } },
      include: { categoria: true, cartao: true },
    }),
    prisma.divida.findMany({ where: { usuarioId: userId, pago: false }, include: { categoria: true } }),
    prisma.faturaCartao.findMany({ where: { usuarioId: userId }, include: { cartao: true } }),
  ]);

  let balance = snapshot.balanceNow;
  const points = [{ date: today.toISOString(), balance }];
  const events = [];
  const processedInvoices = new Set<string>();

  for (let cursor = new Date(today); cursor < end;) {
    cursor.setDate(cursor.getDate() + 1);
    const day = new Date(cursor);
    const dayEvents = [];
    const dayPeriod = getFinancialPeriodRange(startDay, day);
    const dayPaymentKey = getPeriodPaymentKey(dayPeriod);
    const month = getMonthRange(day);

    for (const income of incomes) {
      if (incomeOccursOnDayInPeriod(income, day, dayPeriod)) {
        balance += moneyAmount(income.valor);
        dayEvents.push({ type: "income", label: income.descricao, amount: moneyAmount(income.valor) });
      }
    }

    for (const expense of fixedExpenses) {
      if (fixedExpenseOccursOnDayInPeriod(expense, day, dayPeriod, dayPaymentKey)) {
        const amount = fixedExpenseEffectiveAmount(expense);
        balance -= amount;
        dayEvents.push({ type: "fixed", label: expense.descricao, amount: -amount });
      }
    }

    for (const installment of installments) {
      if (installment.formaPagamento === "CARTAO") {
        continue;
      }

      const number = installmentNumberForMonth(
        installment.dataInicio,
        installment.parcelaInicial,
        new Date(day.getFullYear(), day.getMonth(), 1)
      );
      const diaVencimento = clampDay(day.getFullYear(), day.getMonth(), installmentDueDay(installment));
      const hasInstallmentTxInMonth = transactions.some(
        (transaction) =>
          transaction.compraParceladaId === installment.id &&
          transaction.data.getMonth() === day.getMonth() &&
          transaction.data.getFullYear() === day.getFullYear()
      );

      if (
        !hasInstallmentTxInMonth &&
        number >= installment.parcelaInicial &&
        number <= installment.quantidadeParcelas &&
        day.getDate() === diaVencimento
      ) {
        balance -= moneyAmount(installment.valorParcela);
        dayEvents.push({
          type: "installment",
          label: `${installment.descricao} (${number}/${installment.quantidadeParcelas})`,
          amount: -moneyAmount(installment.valorParcela),
        });
      }
    }

    for (const debt of debts) {
      const debtDay = debt.diaVencimento ?? debt.data.getDate();
      const recurringDueDay = clampDay(day.getFullYear(), day.getMonth(), debtDay);
      const isRecurringDebt =
        debt.recorrente &&
        debt.data <= day &&
        (!debt.dataFim || debt.dataFim >= day) &&
        day.getDate() === recurringDueDay;
      const isSingleDebt = !debt.recorrente && startOfDay(debt.data).getTime() === day.getTime();

      if (isRecurringDebt || isSingleDebt) {
        balance -= moneyAmount(debt.valor);
        dayEvents.push({ type: "debt", label: debt.descricao, amount: -moneyAmount(debt.valor) });
      }
    }

    for (const invoice of invoices) {
      if (
        invoice.status === "PAGA" ||
        processedInvoices.has(invoice.id) ||
        !invoiceIsDueInPeriod(invoice, dayPeriod)
      ) {
        continue;
      }

      const diaVencimento = clampDay(day.getFullYear(), day.getMonth(), invoice.cartao.diaVencimento);
      if (day.getDate() !== diaVencimento) {
        continue;
      }

      const cardOutflows = transactions
        .filter(
          (transaction) =>
            transaction.tipo === "SAIDA" &&
            transaction.cartaoId === invoice.cartaoId &&
            isInRange(transaction.data, dayPeriod)
        )
        .reduce((sum, transaction) => sum + moneyAmount(transaction.valor), 0);
      const remaining = Math.max(0, invoiceEffectiveAmount(invoice) - cardOutflows);

      if (remaining > 0) {
        balance -= remaining;
        processedInvoices.add(invoice.id);
        dayEvents.push({
          type: "invoice",
          label: `Fatura ${invoice.cartao.nome}`,
          amount: -remaining,
        });
      }
    }

    for (const transaction of transactions) {
      if (startOfDay(transaction.data).getTime() === day.getTime()) {
        const amount =
          transaction.tipo === "ENTRADA"
            ? moneyAmount(transaction.valor)
            : -moneyAmount(transaction.valor);
        balance += amount;
        dayEvents.push({ type: "transaction", label: transaction.descricao, amount });
      }
    }

    if (dayEvents.length > 0) {
      events.push({ date: day.toISOString(), events: dayEvents });
    }
    points.push({ date: day.toISOString(), balance });
  }

  const installmentEndings = installments.map((installment) => {
    const remainingMonths = installment.quantidadeParcelas - installment.parcelaInicial;
    const ending = new Date(installment.dataInicio);
    ending.setMonth(ending.getMonth() + remainingMonths);
    return {
      id: installment.id,
      descricao: installment.descricao,
      cartao: installmentPaymentLabel(installment),
      endsAt: ending.toISOString(),
      quantidadeParcelas: installment.quantidadeParcelas,
    };
  });

  return {
    targetDate: end.toISOString(),
    projectedBalance: balance,
    points,
    events,
    installmentEndings,
  };
}

export type CalendarDayItem = {
  id: string;
  type: "income" | "fixed_expense" | "installment" | "invoice" | "misc_expense";
  label: string;
  amount: number;
  category?: { name: string; color: string; icon: string } | null;
  card?: { name: string; color: string } | null;
  source: "income" | "fixed_expense" | "installment" | "invoice" | "transaction";
};

export type CalendarDaySummary = {
  date: string;
  income: number;
  expense: number;
  balance: number;
  items: CalendarDayItem[];
};

export type CalendarFinancialPeriod = {
  start: string;
  end: string;
  label: string;
  startDay: number;
};

export type CalendarMonthData = {
  year: number;
  month: number;
  days: CalendarDaySummary[];
  totals: { income: number; expense: number; balance: number };
  financialPeriod: CalendarFinancialPeriod;
  periodTotals: { income: number; expense: number; balance: number };
  periodDays: CalendarDaySummary[];
};

export function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function toDateKeyFromDb(date: Date) {
  return toDateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function toDateKeyFromLocal(date: Date) {
  return toDateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

const calendarItemTypeOrder: Record<CalendarDayItem["type"], number> = {
  income: 0,
  fixed_expense: 1,
  installment: 2,
  misc_expense: 3,
  invoice: 4,
};

type CalendarDataBundle = Awaited<ReturnType<typeof loadCalendarData>>;

function monthsInRange(range: { start: Date; end: Date }) {
  const months: { month: number; year: number }[] = [];
  const cursor = new Date(range.start.getFullYear(), range.start.getMonth(), 1);

  while (cursor <= range.end) {
    months.push({ month: cursor.getMonth() + 1, year: cursor.getFullYear() });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

function unionDateRange(left: { start: Date; end: Date }, right: { start: Date; end: Date }) {
  return {
    start: left.start < right.start ? left.start : right.start,
    end: left.end > right.end ? left.end : right.end,
  };
}

async function loadCalendarData(userId: string, range: { start: Date; end: Date }) {
  const invoiceMonths = monthsInRange(range);

  return Promise.all([
    prisma.entrada.findMany({
      where: {
        usuarioId: userId,
        OR: [
          {
            recorrente: true,
            data: { lte: range.end },
            OR: [{ dataFim: null }, { dataFim: { gte: range.start } }],
          },
          { recorrente: false, data: { gte: range.start, lte: range.end } },
        ],
      },
      orderBy: { data: "asc" },
    }),
    prisma.despesaFixa.findMany({
      where: { usuarioId: userId, ativo: true },
      include: { categoria: true, pagamentos: true },
      orderBy: { dataInicio: "asc" },
    }),
    prisma.compraParcelada.findMany({
      where: { usuarioId: userId },
      include: { cartao: true, categoria: true, pagamentos: true },
      orderBy: { dataInicio: "asc" },
    }),
    prisma.faturaCartao.findMany({
      where: {
        usuarioId: userId,
        OR: invoiceMonths.map(({ month, year }) => ({ mes: month, ano: year })),
      },
      include: { cartao: true },
    }),
    prisma.movimentacao.findMany({
      where: {
        usuarioId: userId,
        tipo: "SAIDA",
        compraParceladaId: null,
        data: { gte: range.start, lte: range.end },
      },
      include: { categoria: true, cartao: true },
      orderBy: { data: "asc" },
    }),
  ]).then(([incomes, fixedExpenses, installments, invoices, miscTransactions]) => ({
    incomes,
    fixedExpenses,
    installments,
    invoices,
    miscTransactions,
  }));
}

function summarizeCalendarItems(items: CalendarDayItem[]) {
  return items.reduce(
    (acc, item) => {
      if (item.type === "income") {
        acc.income += item.amount;
      } else {
        acc.expense += item.amount;
      }
      acc.balance = acc.income - acc.expense;
      return acc;
    },
    { income: 0, expense: 0, balance: 0 }
  );
}

function buildCalendarDaySummary(
  dateKey: string,
  day: Date,
  data: CalendarDataBundle,
  processedInvoices: Set<string>
): CalendarDaySummary | null {
  const items: CalendarDayItem[] = [];

  for (const income of data.incomes) {
    if (!incomeOccursOnDay(income, day)) continue;

    items.push({
      id: `income-${income.id}-${dateKey}`,
      type: "income",
      label: income.descricao,
      amount: moneyAmount(income.valor),
      source: "income",
    });
  }

  for (const expense of data.fixedExpenses) {
    if (!fixedExpenseOccursOnDay(expense, day)) continue;

    items.push({
      id: `fixed-${expense.id}-${dateKey}`,
      type: "fixed_expense",
      label: expense.descricao,
      amount: fixedExpenseAmount(expense),
      category: {
        name: expense.categoria.nome,
        color: expense.categoria.cor,
        icon: expense.categoria.icone,
      },
      source: "fixed_expense",
    });
  }

  for (const installment of data.installments) {
    if (installment.formaPagamento === "CARTAO") continue;

    for (
      let installmentNumber = installment.parcelaInicial;
      installmentNumber <= installment.quantidadeParcelas;
      installmentNumber++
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
      if (toDateKeyFromLocal(chargeDate) !== dateKey) continue;

      items.push({
        id: `installment-${installment.id}-${installmentNumber}-${dateKey}`,
        type: "installment",
        label: `${installment.descricao} (${installmentNumber}/${installment.quantidadeParcelas})`,
        amount: moneyAmount(installment.valorParcela),
        category: {
          name: installment.categoria.nome,
          color: installment.categoria.cor,
          icon: installment.categoria.icone,
        },
        source: "installment",
      });
    }
  }

  for (const invoice of data.invoices) {
    if (processedInvoices.has(invoice.id)) continue;

    const diaVencimento = clampDay(day.getFullYear(), day.getMonth(), invoice.cartao.diaVencimento);
    if (day.getDate() !== diaVencimento) continue;
    if (invoice.mes !== day.getMonth() + 1 || invoice.ano !== day.getFullYear()) continue;

    processedInvoices.add(invoice.id);
    items.push({
      id: `invoice-${invoice.id}-${dateKey}`,
      type: "invoice",
      label:
        invoice.status === "PAGA"
          ? `Fatura ${invoice.cartao.nome} (paga)`
          : `Fatura ${invoice.cartao.nome}`,
      amount: invoiceEffectiveAmount(invoice),
      card: { name: invoice.cartao.nome, color: invoice.cartao.cor },
      source: "invoice",
    });
  }

  for (const transaction of data.miscTransactions) {
    if (toDateKeyFromDb(transaction.data) !== dateKey) continue;

    items.push({
      id: transaction.id,
      type: "misc_expense",
      label: transaction.descricao,
      amount: moneyAmount(transaction.valor),
      category: transaction.categoria
        ? {
            name: transaction.categoria.nome,
            color: transaction.categoria.cor,
            icon: transaction.categoria.icone,
          }
        : null,
      card: transaction.cartao ? { name: transaction.cartao.nome, color: transaction.cartao.cor } : null,
      source: "transaction",
    });
  }

  if (items.length === 0) return null;

  const sortedItems = items.sort(
    (left, right) => calendarItemTypeOrder[left.type] - calendarItemTypeOrder[right.type]
  );
  const totals = summarizeCalendarItems(sortedItems);

  return {
    date: dateKey,
    ...totals,
    items: sortedItems,
  };
}

function buildCalendarDaysForRange(range: { start: Date; end: Date }, data: CalendarDataBundle) {
  const days: CalendarDaySummary[] = [];
  const processedInvoices = new Set<string>();
  const cursor = startOfDay(range.start);
  const end = startOfDay(range.end);

  for (let day = new Date(cursor); day <= end; day.setDate(day.getDate() + 1)) {
    const current = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12, 0, 0, 0);
    const dateKey = toDateKeyFromLocal(current);
    const summary = buildCalendarDaySummary(dateKey, current, data, processedInvoices);
    if (summary) days.push(summary);
  }

  return days;
}

function sumCalendarDayTotals(days: CalendarDaySummary[]) {
  return days.reduce(
    (acc, day) => ({
      income: acc.income + day.income,
      expense: acc.expense + day.expense,
      balance: acc.balance + day.balance,
    }),
    { income: 0, expense: 0, balance: 0 }
  );
}

export async function getCalendarMonth(userId: string, year: number, month: number): Promise<CalendarMonthData> {
  const monthDate = new Date(year, month - 1, 1);
  const monthRange = getMonthRange(monthDate);
  const today = new Date();
  const { period, label, startDay } = await getUserFinancialPeriod(userId, today);
  const fetchRange = unionDateRange(monthRange, period);
  const data = await loadCalendarData(userId, fetchRange);

  const days = buildCalendarDaysForRange(monthRange, data);
  const periodDays = buildCalendarDaysForRange(period, data);
  const totals = sumCalendarDayTotals(days);
  const periodTotals = sumCalendarDayTotals(periodDays);

  return {
    year,
    month,
    days,
    totals,
    financialPeriod: {
      start: toDateKeyFromLocal(period.start),
      end: toDateKeyFromLocal(period.end),
      label,
      startDay,
    },
    periodTotals,
    periodDays,
  };
}
