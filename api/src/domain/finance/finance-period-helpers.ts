import { invoiceEffectiveAmount } from "../invoice/index.js";
import { moneyAmount } from "../money.js";
import {
  calendarDateOnOrBefore,
  getFinancialPeriodRange,
  getMonthRange,
  isCalendarDateInPeriod,
  isInRange,
  startOfDay,
  type DateRange,
} from "./financial-period.js";

type RecurringRecord = {
  tipoRecorrencia: string;
  diaRecorrencia: number | null;
  mesRecorrencia: number | null;
  data: Date;
};

type IncomeRecord = RecurringRecord & {
  valor: Parameters<typeof moneyAmount>[0];
  recorrente: boolean;
  dataFim: Date | null;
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

function clampDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

function normalizedRecurrenceType(record: RecurringRecord, fallback = "MENSAL") {
  return record.tipoRecorrencia && record.tipoRecorrencia !== "NENHUMA"
    ? record.tipoRecorrencia
    : fallback;
}

function recurringDateForMonth(year: number, month: number, day: number) {
  return new Date(year, month, clampDay(year, month, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: RecurringRecord, month: DateRange, fallback = "MENSAL") {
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
    const recurrenceMonth = record.mesRecorrencia ?? record.data.getMonth() + 1;
    if (recurrenceMonth !== month.start.getMonth() + 1) return [];
  }

  const recurrenceDay = record.diaRecorrencia ?? record.data.getDate();
  const date = recurringDateForMonth(month.start.getFullYear(), month.start.getMonth(), recurrenceDay);
  return date >= startOfDay(record.data) ? [date] : [];
}

export function recurringOccurrenceDatesForPeriod(record: RecurringRecord, period: DateRange, fallback = "MENSAL") {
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

export function incomeAmountForPeriod(income: IncomeRecord, period: DateRange) {
  const amount = moneyAmount(income.valor);
  if (!income.recorrente) {
    return isInRange(income.data, period) ? amount : 0;
  }

  return (
    amount *
    recurringOccurrenceDatesForPeriod(income, period).filter(
      (date) => !income.dataFim || calendarDateOnOrBefore(date, income.dataFim)
    ).length
  );
}

export function incomeAmountToDateForPeriod(income: IncomeRecord, period: DateRange, today: Date) {
  const amount = moneyAmount(income.valor);
  if (!income.recorrente) {
    return isInRange(income.data, period) && startOfDay(income.data) <= today ? amount : 0;
  }

  return (
    amount *
    recurringOccurrenceDatesForPeriod(income, period).filter(
      (date) =>
        startOfDay(date) <= today && (!income.dataFim || calendarDateOnOrBefore(date, income.dataFim))
    ).length
  );
}

export function incomeOccursOnDayInPeriod(income: IncomeRecord, day: Date, period: DateRange) {
  if (!isInRange(day, period)) return false;
  if (!income.recorrente) {
    return startOfDay(income.data).getTime() === startOfDay(day).getTime();
  }
  return recurringOccurrenceDatesForPeriod(income, period).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

export function fixedExpenseOccurrenceDatesForPeriod(expense: FixedExpenseRecord, period: DateRange) {
  if (!expense.ativo || expense.dataInicio > period.end || (expense.dataFim && expense.dataFim < period.start)) {
    return [];
  }

  return recurringOccurrenceDatesForPeriod(
    {
      tipoRecorrencia: expense.tipoRecorrencia,
      diaRecorrencia: expense.diaRecorrencia ?? expense.diaVencimento,
      mesRecorrencia: expense.mesRecorrencia,
      data: expense.dataInicio,
    },
    period
  ).filter((date) => !expense.dataFim || calendarDateOnOrBefore(date, expense.dataFim));
}

export function fixedExpenseAmount(expense: FixedExpenseRecord) {
  return moneyAmount(expense.valor) * (1 + Math.abs(expense.margemVariacao) / 100);
}

export function fixedExpenseAmountForPeriod(expense: FixedExpenseRecord, period: DateRange) {
  return fixedExpenseAmount(expense) * fixedExpenseOccurrenceDatesForPeriod(expense, period).length;
}

export function fixedExpenseIsPaidForPeriod(
  expense: FixedExpenseRecord,
  paymentKey: { month: number; year: number }
) {
  return Boolean(
    expense.pagamentos?.some(
      (payment) =>
        payment.pago && payment.mes === paymentKey.month && payment.ano === paymentKey.year
    )
  );
}

export function fixedExpensePaidAmountForPeriod(
  expense: FixedExpenseRecord,
  period: DateRange,
  paymentKey: { month: number; year: number }
) {
  return fixedExpenseIsPaidForPeriod(expense, paymentKey)
    ? fixedExpenseAmountForPeriod(expense, period)
    : 0;
}

export function fixedExpenseOccursOnDayInPeriod(
  expense: FixedExpenseRecord,
  day: Date,
  period: DateRange,
  _paymentKey?: { month: number; year: number }
) {
  // Paid status must not hide the occurrence: Dashboard saídas still count paid
  // fixed expenses, so the calendar keeps the same visibility (label paid in UI).
  return fixedExpenseOccurrenceDatesForPeriod(expense, period).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

export function invoiceDueDate(invoice: InvoiceRecord) {
  return new Date(
    invoice.ano,
    invoice.mes - 1,
    clampDay(invoice.ano, invoice.mes - 1, invoice.cartao.diaVencimento),
    12,
    0,
    0,
    0
  );
}

/** Fatura pertence ao período se o vencimento (diaVencimento no mês da fatura) cair no intervalo. */
export function invoiceIsDueInPeriod(invoice: InvoiceRecord, period: DateRange) {
  return isCalendarDateInPeriod(invoiceDueDate(invoice), period);
}

export function invoiceRemainingForPeriod(
  invoices: InvoiceRecord[],
  transactions: TransactionRecord[],
  period: DateRange
) {
  return invoices
    .filter((invoice) => invoice.status !== "PAGA" && invoiceIsDueInPeriod(invoice, period))
    .reduce((sum, invoice) => {
      const effective = invoiceEffectiveAmount(invoice);
      const cardOutflows = transactions
        .filter(
          (transaction) =>
            transaction.tipo === "SAIDA" &&
            transaction.cartaoId === invoice.cartaoId &&
            isInRange(transaction.data, period)
        )
        .reduce((total, transaction) => total + moneyAmount(transaction.valor), 0);

      return sum + Math.max(0, effective - cardOutflows);
    }, 0);
}

export function invoiceEffectiveTotalForPeriod(invoices: InvoiceRecord[], period: DateRange) {
  return invoices
    .filter((invoice) => invoiceIsDueInPeriod(invoice, period))
    .reduce((sum, invoice) => sum + invoiceEffectiveAmount(invoice), 0);
}

export function invoicePaidTotalForPeriod(invoices: InvoiceRecord[], period: DateRange) {
  return invoices
    .filter((invoice) => invoice.status === "PAGA" && invoiceIsDueInPeriod(invoice, period))
    .reduce((sum, invoice) => sum + invoiceEffectiveAmount(invoice), 0);
}

export function iterateFinancialPeriods(
  startDay: number,
  referenceDate: Date,
  count: number
): DateRange[] {
  const periods: DateRange[] = [];
  let ref = new Date(referenceDate);

  for (let index = 0; index < count; index += 1) {
    const period = getFinancialPeriodRange(startDay, ref);
    periods.unshift(period);
    ref = new Date(period.start.getTime() - MS_PER_DAY);
  }

  return periods;
}

/** RN-022 — folga após saídas (inclui avulsos já registrados) ÷ dias restantes. */
export function computeMiscAllowance(params: {
  spendableIncome: number;
  periodOutflows: number;
  inflowTransactions: number;
  daysRemaining: number;
}) {
  const availableForMisc = Math.max(
    0,
    params.spendableIncome + params.inflowTransactions - params.periodOutflows
  );

  return {
    availableForMisc,
    miscDailyAllowance: availableForMisc / Math.max(1, params.daysRemaining),
  };
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;
