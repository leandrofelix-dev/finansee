import { invoiceEffectiveAmount } from "../invoice/index.js";
import {
  getFinancialPeriodRange,
  getMonthRange,
  isInRange,
  startOfDay,
  type DateRange,
} from "./financial-period.js";

type RecurringRecord = {
  recurrenceType: string;
  recurrenceDay: number | null;
  recurrenceMonth: number | null;
  date: Date;
};

type IncomeRecord = RecurringRecord & {
  amount: number;
  isRecurring: boolean;
  endDate: Date | null;
};

type FixedExpenseRecord = {
  amount: number;
  variationMargin: number;
  recurrenceType: string;
  recurrenceDay: number | null;
  recurrenceMonth: number | null;
  dueDay: number;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  isEmergencyReserve?: boolean;
  payments?: Array<{
    isPaid: boolean;
    month: number;
    year: number;
  }>;
};

type InvoiceRecord = {
  cardId: string;
  realAmount: number;
  expectedAmount: number | null;
  realAmountOverridden: boolean;
  status: string;
  month: number;
  year: number;
  card: { dueDay: number };
};

type TransactionRecord = {
  amount: number;
  type: string;
  date: Date;
  cardId: string | null;
  installmentId: string | null;
  categoryId: string | null;
};

function clampDay(year: number, month: number, day: number) {
  return Math.min(day, new Date(year, month + 1, 0).getDate());
}

function normalizedRecurrenceType(record: RecurringRecord, fallback = "MONTHLY") {
  return record.recurrenceType && record.recurrenceType !== "NONE" ? record.recurrenceType : fallback;
}

function recurringDateForMonth(year: number, month: number, day: number) {
  return new Date(year, month, clampDay(year, month, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: RecurringRecord, month: DateRange, fallback = "MONTHLY") {
  const type = normalizedRecurrenceType(record, fallback);
  const dates: Date[] = [];

  if (type === "WEEKLY") {
    const weekday = record.recurrenceDay ?? record.date.getDay();
    for (let cursor = new Date(month.start); cursor <= month.end; cursor.setDate(cursor.getDate() + 1)) {
      const day = startOfDay(cursor);
      if (day >= startOfDay(record.date) && day.getDay() === weekday) {
        dates.push(new Date(day));
      }
    }
    return dates;
  }

  if (type === "BIWEEKLY") {
    const baseDay = record.recurrenceDay ?? record.date.getDate();
    const year = month.start.getFullYear();
    const monthIndex = month.start.getMonth();
    const days = Array.from(new Set([baseDay, baseDay + 14].map((day) => clampDay(year, monthIndex, day))));
    return days
      .map((day) => recurringDateForMonth(year, monthIndex, day))
      .filter((date) => date >= startOfDay(record.date));
  }

  if (type === "YEARLY") {
    const recurrenceMonth = record.recurrenceMonth ?? record.date.getMonth() + 1;
    if (recurrenceMonth !== month.start.getMonth() + 1) return [];
  }

  const recurrenceDay = record.recurrenceDay ?? record.date.getDate();
  const date = recurringDateForMonth(month.start.getFullYear(), month.start.getMonth(), recurrenceDay);
  return date >= startOfDay(record.date) ? [date] : [];
}

export function recurringOccurrenceDatesForPeriod(record: RecurringRecord, period: DateRange, fallback = "MONTHLY") {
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
  if (!income.isRecurring) {
    return isInRange(income.date, period) ? income.amount : 0;
  }

  return (
    income.amount *
    recurringOccurrenceDatesForPeriod(income, period).filter(
      (date) => !income.endDate || date <= startOfDay(income.endDate)
    ).length
  );
}

export function incomeAmountToDateForPeriod(income: IncomeRecord, period: DateRange, today: Date) {
  if (!income.isRecurring) {
    return isInRange(income.date, period) && startOfDay(income.date) <= today ? income.amount : 0;
  }

  return (
    income.amount *
    recurringOccurrenceDatesForPeriod(income, period).filter(
      (date) => startOfDay(date) <= today && (!income.endDate || date <= startOfDay(income.endDate))
    ).length
  );
}

export function incomeOccursOnDayInPeriod(income: IncomeRecord, day: Date, period: DateRange) {
  if (!isInRange(day, period)) return false;
  if (!income.isRecurring) {
    return startOfDay(income.date).getTime() === startOfDay(day).getTime();
  }
  return recurringOccurrenceDatesForPeriod(income, period).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

export function fixedExpenseOccurrenceDatesForPeriod(expense: FixedExpenseRecord, period: DateRange) {
  if (!expense.isActive || expense.startDate > period.end || (expense.endDate && expense.endDate < period.start)) {
    return [];
  }

  return recurringOccurrenceDatesForPeriod(
    {
      recurrenceType: expense.recurrenceType,
      recurrenceDay: expense.recurrenceDay ?? expense.dueDay,
      recurrenceMonth: expense.recurrenceMonth,
      date: expense.startDate,
    },
    period
  ).filter((date) => !expense.endDate || date <= expense.endDate);
}

export function fixedExpenseAmount(expense: FixedExpenseRecord) {
  return expense.amount * (1 + Math.abs(expense.variationMargin) / 100);
}

export function fixedExpenseAmountForPeriod(expense: FixedExpenseRecord, period: DateRange) {
  return fixedExpenseAmount(expense) * fixedExpenseOccurrenceDatesForPeriod(expense, period).length;
}

export function fixedExpenseIsPaidForPeriod(
  expense: FixedExpenseRecord,
  paymentKey: { month: number; year: number }
) {
  return Boolean(
    expense.payments?.some(
      (payment) =>
        payment.isPaid && payment.month === paymentKey.month && payment.year === paymentKey.year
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
  paymentKey: { month: number; year: number }
) {
  if (fixedExpenseIsPaidForPeriod(expense, paymentKey)) return false;

  return fixedExpenseOccurrenceDatesForPeriod(expense, period).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

export function invoiceDueDate(invoice: InvoiceRecord) {
  return new Date(
    invoice.year,
    invoice.month - 1,
    clampDay(invoice.year, invoice.month - 1, invoice.card.dueDay),
    12,
    0,
    0,
    0
  );
}

export function invoiceIsDueInPeriod(invoice: InvoiceRecord, period: DateRange) {
  return isInRange(invoiceDueDate(invoice), period);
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
            transaction.type === "OUTFLOW" &&
            transaction.cardId === invoice.cardId &&
            isInRange(transaction.date, period)
        )
        .reduce((total, transaction) => total + transaction.amount, 0);

      return sum + Math.max(0, effective - cardOutflows);
    }, 0);
}

export function invoiceEffectiveTotalForPeriod(invoices: InvoiceRecord[], period: DateRange) {
  return invoices
    .filter((invoice) => invoice.status !== "PAGA" && invoiceIsDueInPeriod(invoice, period))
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

const MS_PER_DAY = 1000 * 60 * 60 * 24;
