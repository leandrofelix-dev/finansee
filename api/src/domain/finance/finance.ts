import { prisma } from "../../infrastructure/prisma/client.js";
import { chargeDateForInstallmentNumber } from "../card/billing-cycle.js";
import { installmentDueDay, installmentPaymentLabel } from "../installment/index.js";
import { invoiceEffectiveAmount } from "../invoice/index.js";
import { getUserFinancialPeriod } from "../user/preferences.js";
import {
  fixedExpenseAmountForPeriod,
  fixedExpenseIsPaidForPeriod,
  fixedExpenseOccurrenceDatesForPeriod,
  fixedExpensePaidAmountForPeriod,
  incomeAmountForPeriod,
  incomeAmountToDateForPeriod,
  incomeOccursOnDayInPeriod,
  invoiceEffectiveTotalForPeriod,
  invoiceIsDueInPeriod,
  invoiceRemainingForPeriod,
  iterateFinancialPeriods,
  fixedExpenseOccursOnDayInPeriod,
  fixedExpenseAmount as fixedExpenseEffectiveAmount,
} from "./finance-period-helpers.js";
import { getFinancialPeriodRange, getMonthRange, getPeriodPaymentKey, isInRange, startOfDay } from "./financial-period.js";
import { buildWorkflowSteps } from "./workflow.js";

export { startOfDay, getMonthRange, getFinancialPeriodRange } from "./financial-period.js";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

type MonthRange = {
  start: Date;
  end: Date;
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

type IncomeRecord = {
  amount: number;
  isRecurring: boolean;
  recurrenceType: string;
  recurrenceDay: number | null;
  recurrenceMonth: number | null;
  recurrenceCount: number | null;
  date: Date;
  endDate: Date | null;
};

type RecurringRecord = {
  recurrenceType: string;
  recurrenceDay: number | null;
  recurrenceMonth: number | null;
  date: Date;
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
  startDate: Date,
  currentInstallment: number,
  monthDate: Date
) {
  return currentInstallment + monthsBetween(startDate, monthDate);
}

function isInMonth(date: Date, month: MonthRange) {
  return date >= month.start && date <= month.end;
}

function installmentPaidToDate(transactions: TransactionRecord[], today: Date) {
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "OUTFLOW" &&
        transaction.installmentId &&
        transaction.date <= today
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

function nonInstallmentOutflowToDate(transactions: TransactionRecord[], today: Date) {
  return transactions
    .filter(
      (transaction) =>
        transaction.type === "OUTFLOW" &&
        !transaction.installmentId &&
        transaction.date <= today
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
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
        invoice.month === month.start.getMonth() + 1 &&
        invoice.year === month.start.getFullYear()
    )
    .reduce((sum, invoice) => {
      const cardOutflows = transactions
        .filter(
          (transaction) =>
            transaction.type === "OUTFLOW" &&
            transaction.cardId === invoice.cardId &&
            isInMonth(transaction.date, month)
        )
        .reduce((total, transaction) => total + transaction.amount, 0);

      return sum + Math.max(0, invoice.realAmount - cardOutflows);
    }, 0);
}

function normalizedRecurrenceType(record: RecurringRecord, fallback = "MONTHLY") {
  return record.recurrenceType && record.recurrenceType !== "NONE" ? record.recurrenceType : fallback;
}

function recurringDateForMonth(year: number, month: number, day: number) {
  return new Date(year, month, clampDay(year, month, day), 12, 0, 0, 0);
}

function recurringOccurrenceDatesForMonth(record: RecurringRecord, month: MonthRange, fallback = "MONTHLY") {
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

function incomeOccurrenceDatesForMonth(income: IncomeRecord, month: MonthRange) {
  if (!income.isRecurring) {
    return isInMonth(income.date, month) ? [startOfDay(income.date)] : [];
  }

  return recurringOccurrenceDatesForMonth(income, month).filter(
    (date) => !income.endDate || date <= startOfDay(income.endDate)
  );
}

function incomeAmountForMonth(income: IncomeRecord, month: MonthRange) {
  return income.amount * incomeOccurrenceDatesForMonth(income, month).length;
}

function incomeAmountToDate(income: IncomeRecord, month: MonthRange, today: Date) {
  return income.amount * incomeOccurrenceDatesForMonth(income, month).filter(
    (date) => startOfDay(date) <= today
  ).length;
}

function incomeOccursOnDay(income: IncomeRecord, day: Date) {
  return incomeOccurrenceDatesForMonth(income, getMonthRange(day)).some(
    (date) => startOfDay(date).getTime() === startOfDay(day).getTime()
  );
}

function fixedExpenseOccurrenceDatesForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  if (!expense.isActive || expense.startDate > month.end || (expense.endDate && expense.endDate < month.start)) {
    return [];
  }

  return recurringOccurrenceDatesForMonth(
    {
      recurrenceType: expense.recurrenceType,
      recurrenceDay: expense.recurrenceDay ?? expense.dueDay,
      recurrenceMonth: expense.recurrenceMonth,
      date: expense.startDate,
    },
    month
  ).filter((date) => (!expense.endDate || date <= expense.endDate));
}

function fixedExpenseAmount(expense: FixedExpenseRecord) {
  return expense.amount * (1 + Math.abs(expense.variationMargin) / 100);
}

function fixedExpenseAmountForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  return fixedExpenseAmount(expense) * fixedExpenseOccurrenceDatesForMonth(expense, month).length;
}

function fixedExpenseIsPaidForMonth(expense: FixedExpenseRecord, month: MonthRange) {
  return Boolean(
    expense.payments?.some(
      (payment) =>
        payment.isPaid &&
        payment.month === month.start.getMonth() + 1 &&
        payment.year === month.start.getFullYear()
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
  const today = startOfDay(referenceDate);
  const { period, label: periodLabel, paymentKey, startDay } = await getUserFinancialPeriod(userId, referenceDate);
  const month = period;

  const [incomes, fixedExpenses, installments, transactions, categories, allInvoices, debts] =
    await Promise.all([
      prisma.income.findMany({
        where: {
          userId,
          OR: [
            {
              isRecurring: true,
              date: { lte: period.end },
              OR: [{ endDate: null }, { endDate: { gte: period.start } }],
            },
            { isRecurring: false, date: { gte: period.start, lte: period.end } },
          ],
        },
        orderBy: { date: "asc" },
      }),
      prisma.fixedExpense.findMany({
        where: {
          userId,
          isActive: true,
          startDate: { lte: period.end },
          OR: [{ endDate: null }, { endDate: { gte: period.start } }],
        },
        include: {
          category: true,
          payments: {
            where: {
              month: paymentKey.month,
              year: paymentKey.year,
            },
          },
        },
        orderBy: { dueDay: "asc" },
      }),
      prisma.installment.findMany({
        where: { userId },
        include: { card: true, category: true },
        orderBy: { startDate: "asc" },
      }),
      prisma.transaction.findMany({
        where: { userId, date: { gte: period.start, lte: period.end } },
        include: { category: true, card: true },
        orderBy: { date: "desc" },
      }),
      prisma.category.findMany({ where: { userId }, orderBy: { name: "asc" } }),
      prisma.cardInvoice.findMany({
        where: { userId },
        include: { card: true },
        orderBy: { realAmount: "desc" },
      }),
      prisma.debt.findMany({
        where: {
          userId,
          isPaid: false,
          OR: [
            { isRecurring: true, date: { lte: period.end }, OR: [{ endDate: null }, { endDate: { gte: period.start } }] },
            { isRecurring: false, date: { gte: period.start, lte: period.end } },
          ],
        },
        include: { category: true },
        orderBy: { date: "asc" },
      }),
    ]);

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

  const reserveExpenses = fixedExpenses.filter((expense) => expense.isEmergencyReserve);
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
        installment.startDate,
        installment.currentInstallment,
        period.start
      ),
    }))
    .filter(
      (installment) =>
        installment.installmentNumber >= installment.currentInstallment &&
        installment.installmentNumber <= installment.totalInstallments
    );
  const installmentProjected = periodInstallments.reduce(
    (sum, installment) => sum + installment.amountPerInstallment,
    0
  );
  const monthlyDebts = debts.filter((debt) => {
    if (!debt.isRecurring) {
      return debt.date >= period.start && debt.date <= period.end;
    }

    return debt.date <= period.end && (!debt.endDate || debt.endDate >= period.start);
  });
  const debtProjected = monthlyDebts.reduce((sum, debt) => sum + debt.amount, 0);
  const outflowToDate = transactions
    .filter((transaction) => transaction.type === "OUTFLOW" && transaction.date <= today)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const inflowTransactions = transactions
    .filter((transaction) => transaction.type === "INFLOW")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const inflowTransactionsToDate = transactions
    .filter((transaction) => transaction.type === "INFLOW" && transaction.date <= today)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const inflowTransactionsRemaining = Math.max(0, inflowTransactions - inflowTransactionsToDate);

  const installmentPaid = installmentPaidToDate(transactions, today);
  const remainingInstallment = Math.max(0, installmentProjected - installmentPaid);
  const invoiceProjected = invoiceRemainingForPeriod(invoices, transactions, period);
  const invoiceEffectiveTotal = invoiceEffectiveTotalForPeriod(invoices, period);
  const invoicesNeedingReal = invoices.filter(
    (invoice) =>
      invoice.status !== "PAGA" && !invoice.realAmountOverridden && invoiceIsDueInPeriod(invoice, period)
  ).length;

  const miscSpentToDate = nonInstallmentOutflowToDate(transactions, today);
  const availableForMisc = Math.max(
    0,
    spendableIncome - fixedProjected - invoiceEffectiveTotal - miscSpentToDate
  );

  const daysRemaining = Math.max(1, Math.ceil((period.end.getTime() - today.getTime()) / MS_PER_DAY));
  const miscDailyAllowance = availableForMisc / daysRemaining;
  const healthyDailySpend = miscDailyAllowance;

  const categoryAllocations: CategoryAllocation[] = categories.map((category) => {
    const directSpent = transactions
      .filter(
        (transaction) =>
          transaction.type === "OUTFLOW" &&
          transaction.categoryId === category.id &&
          !transaction.installmentId
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const committedFixed = fixedExpenses
      .filter((expense) => expense.categoryId === category.id)
      .reduce((sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period), 0);
    const committedInstallments = periodInstallments
      .filter((installment) => installment.categoryId === category.id)
      .reduce((sum, installment) => sum + installment.amountPerInstallment, 0);
    const committedDebts = monthlyDebts
      .filter((debt) => debt.categoryId === category.id)
      .reduce((sum, debt) => sum + debt.amount, 0);
    const committed = committedFixed + committedInstallments + committedDebts;
    const spent = directSpent + committed;
    const target =
      category.maxLimit ?? (category.allocationPercentage ? spendableIncome * (category.allocationPercentage / 100) : 0);
    const remaining = target > 0 ? target - spent : null;

    return {
      id: category.id,
      name: category.name,
      color: category.color,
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
    invoiceProjected;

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
    healthyDailySpend,
    availableForMisc,
    miscDailyAllowance,
    miscSpentToDate,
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
  incomes: Awaited<ReturnType<typeof prisma.income.findMany>>,
  month: MonthRange
) {
  return incomes
    .reduce((sum, income) => sum + incomeAmountForMonth(income, month), 0);
}

function fixedForMonth(
  fixedExpenses: Awaited<ReturnType<typeof prisma.fixedExpense.findMany>>,
  month: MonthRange
) {
  return fixedExpenses
    .reduce((sum, expense) => sum + fixedExpenseAmountForMonth(expense, month), 0);
}

function installmentsForMonth(
  installments: Awaited<ReturnType<typeof prisma.installment.findMany>>,
  month: MonthRange
) {
  return installments
    .map((installment) => ({
      ...installment,
      installmentNumber: installmentNumberForMonth(
        installment.startDate,
        installment.currentInstallment,
        month.start
      ),
    }))
    .filter(
      (installment) =>
        installment.installmentNumber >= installment.currentInstallment &&
        installment.installmentNumber <= installment.totalInstallments
    )
    .reduce((sum, installment) => sum + installment.amountPerInstallment, 0);
}

function debtsForMonth(
  debts: Awaited<ReturnType<typeof prisma.debt.findMany>>,
  month: MonthRange
) {
  return debts
    .filter((debt) => {
      if (!debt.isRecurring) {
        return debt.date >= month.start && debt.date <= month.end;
      }

      return debt.date <= month.end && (!debt.endDate || debt.endDate >= month.start);
    })
    .reduce((sum, debt) => sum + debt.amount, 0);
}

export async function getMonthlyCashflow(userId: string, periods = 12, referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  const { startDay } = await getUserFinancialPeriod(userId, referenceDate);
  const [incomes, fixedExpenses, installments, transactions, debts, invoices] = await Promise.all([
    prisma.income.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.fixedExpense.findMany({ where: { userId, isActive: true }, include: { category: true, payments: true } }),
    prisma.installment.findMany({ where: { userId }, include: { card: true, category: true } }),
    prisma.transaction.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.debt.findMany({ where: { userId, isPaid: false }, include: { category: true } }),
    prisma.cardInvoice.findMany({ where: { userId }, include: { card: true } }),
  ]);

  const formatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });
  const periodRanges = iterateFinancialPeriods(startDay, today, periods);
  const points: MonthlyCashflowPoint[] = periodRanges.map((period) => {
    const periodTransactions = transactions.filter((transaction) => isInRange(transaction.date, period));

    const income =
      incomes.reduce((sum, item) => sum + incomeAmountForPeriod(item, period), 0) +
      periodTransactions
        .filter((transaction) => transaction.type === "INFLOW")
        .reduce((sum, transaction) => sum + transaction.amount, 0);

    const nonInstallmentOutflow = periodTransactions
      .filter((transaction) => transaction.type === "OUTFLOW" && !transaction.installmentId)
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const periodInstallments = installments
      .map((installment) => ({
        ...installment,
        installmentNumber: installmentNumberForMonth(
          installment.startDate,
          installment.currentInstallment,
          period.start
        ),
      }))
      .filter(
        (installment) =>
          installment.installmentNumber >= installment.currentInstallment &&
          installment.installmentNumber <= installment.totalInstallments
      )
      .reduce((sum, installment) => sum + installment.amountPerInstallment, 0);

    const fixedTotal = fixedExpenses.reduce(
      (sum, expense) => sum + fixedExpenseAmountForPeriod(expense, period),
      0
    );

    const debtTotal = debts
      .filter((debt) => {
        if (!debt.isRecurring) {
          return debt.date >= period.start && debt.date <= period.end;
        }
        return debt.date <= period.end && (!debt.endDate || debt.endDate >= period.start);
      })
      .reduce((sum, debt) => sum + debt.amount, 0);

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
    prisma.income.findMany({ where: { userId }, orderBy: { date: "asc" } }),
    prisma.fixedExpense.findMany({ where: { userId, isActive: true }, include: { category: true, payments: true } }),
    prisma.installment.findMany({ where: { userId }, include: { card: true, category: true } }),
    prisma.transaction.findMany({
      where: { userId, date: { gte: rangeStart, lte: end } },
      include: { category: true, card: true },
    }),
    prisma.debt.findMany({ where: { userId, isPaid: false }, include: { category: true } }),
    prisma.cardInvoice.findMany({ where: { userId }, include: { card: true } }),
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
        balance += income.amount;
        dayEvents.push({ type: "income", label: income.description, amount: income.amount });
      }
    }

    for (const expense of fixedExpenses) {
      if (fixedExpenseOccursOnDayInPeriod(expense, day, dayPeriod, dayPaymentKey)) {
        const amount = fixedExpenseEffectiveAmount(expense);
        balance -= amount;
        dayEvents.push({ type: "fixed", label: expense.description, amount: -amount });
      }
    }

    for (const installment of installments) {
      const number = installmentNumberForMonth(
        installment.startDate,
        installment.currentInstallment,
        new Date(day.getFullYear(), day.getMonth(), 1)
      );
      const dueDay = clampDay(day.getFullYear(), day.getMonth(), installmentDueDay(installment));
      const hasInstallmentTxInMonth = transactions.some(
        (transaction) =>
          transaction.installmentId === installment.id &&
          transaction.date.getMonth() === day.getMonth() &&
          transaction.date.getFullYear() === day.getFullYear()
      );

      if (
        !hasInstallmentTxInMonth &&
        number >= installment.currentInstallment &&
        number <= installment.totalInstallments &&
        day.getDate() === dueDay
      ) {
        balance -= installment.amountPerInstallment;
        dayEvents.push({
          type: "installment",
          label: `${installment.description} (${number}/${installment.totalInstallments})`,
          amount: -installment.amountPerInstallment,
        });
      }
    }

    for (const debt of debts) {
      const debtDay = debt.dueDay ?? debt.date.getDate();
      const recurringDueDay = clampDay(day.getFullYear(), day.getMonth(), debtDay);
      const isRecurringDebt =
        debt.isRecurring &&
        debt.date <= day &&
        (!debt.endDate || debt.endDate >= day) &&
        day.getDate() === recurringDueDay;
      const isSingleDebt = !debt.isRecurring && startOfDay(debt.date).getTime() === day.getTime();

      if (isRecurringDebt || isSingleDebt) {
        balance -= debt.amount;
        dayEvents.push({ type: "debt", label: debt.description, amount: -debt.amount });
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

      const dueDay = clampDay(day.getFullYear(), day.getMonth(), invoice.card.dueDay);
      if (day.getDate() !== dueDay) {
        continue;
      }

      const cardOutflows = transactions
        .filter(
          (transaction) =>
            transaction.type === "OUTFLOW" &&
            transaction.cardId === invoice.cardId &&
            isInRange(transaction.date, dayPeriod)
        )
        .reduce((sum, transaction) => sum + transaction.amount, 0);
      const remaining = Math.max(0, invoiceEffectiveAmount(invoice) - cardOutflows);

      if (remaining > 0) {
        balance -= remaining;
        processedInvoices.add(invoice.id);
        dayEvents.push({
          type: "invoice",
          label: `Fatura ${invoice.card.name}`,
          amount: -remaining,
        });
      }
    }

    for (const transaction of transactions) {
      if (startOfDay(transaction.date).getTime() === day.getTime()) {
        const amount = transaction.type === "INFLOW" ? transaction.amount : -transaction.amount;
        balance += amount;
        dayEvents.push({ type: "transaction", label: transaction.description, amount });
      }
    }

    if (dayEvents.length > 0) {
      events.push({ date: day.toISOString(), events: dayEvents });
    }
    points.push({ date: day.toISOString(), balance });
  }

  const installmentEndings = installments.map((installment) => {
    const remainingMonths = installment.totalInstallments - installment.currentInstallment;
    const ending = new Date(installment.startDate);
    ending.setMonth(ending.getMonth() + remainingMonths);
    return {
      id: installment.id,
      description: installment.description,
      card: installmentPaymentLabel(installment),
      endsAt: ending.toISOString(),
      totalInstallments: installment.totalInstallments,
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
  category?: { name: string; color: string } | null;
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
    prisma.income.findMany({
      where: {
        userId,
        OR: [
          {
            isRecurring: true,
            date: { lte: range.end },
            OR: [{ endDate: null }, { endDate: { gte: range.start } }],
          },
          { isRecurring: false, date: { gte: range.start, lte: range.end } },
        ],
      },
      orderBy: { date: "asc" },
    }),
    prisma.fixedExpense.findMany({
      where: { userId, isActive: true },
      include: { category: true, payments: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.installment.findMany({
      where: { userId },
      include: { card: true, category: true, payments: true },
      orderBy: { startDate: "asc" },
    }),
    prisma.cardInvoice.findMany({
      where: {
        userId,
        OR: invoiceMonths.map(({ month, year }) => ({ month, year })),
      },
      include: { card: true },
    }),
    prisma.transaction.findMany({
      where: {
        userId,
        type: "OUTFLOW",
        installmentId: null,
        date: { gte: range.start, lte: range.end },
      },
      include: { category: true, card: true },
      orderBy: { date: "asc" },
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
      label: income.description,
      amount: income.amount,
      source: "income",
    });
  }

  for (const expense of data.fixedExpenses) {
    if (!fixedExpenseOccursOnDay(expense, day)) continue;

    items.push({
      id: `fixed-${expense.id}-${dateKey}`,
      type: "fixed_expense",
      label: expense.description,
      amount: fixedExpenseAmount(expense),
      category: { name: expense.category.name, color: expense.category.color },
      source: "fixed_expense",
    });
  }

  for (const installment of data.installments) {
    if (installment.paymentMethod === "CARD") continue;

    for (
      let installmentNumber = installment.currentInstallment;
      installmentNumber <= installment.totalInstallments;
      installmentNumber++
    ) {
      const isPaid = installment.payments.some(
        (payment) => payment.installmentNumber === installmentNumber && payment.isPaid
      );
      if (isPaid) continue;

      const chargeDate = chargeDateForInstallmentNumber(
        installment.startDate,
        installment.currentInstallment,
        installmentNumber
      );
      if (toDateKeyFromLocal(chargeDate) !== dateKey) continue;

      items.push({
        id: `installment-${installment.id}-${installmentNumber}-${dateKey}`,
        type: "installment",
        label: `${installment.description} (${installmentNumber}/${installment.totalInstallments})`,
        amount: installment.amountPerInstallment,
        category: { name: installment.category.name, color: installment.category.color },
        source: "installment",
      });
    }
  }

  for (const invoice of data.invoices) {
    if (processedInvoices.has(invoice.id)) continue;

    const dueDay = clampDay(day.getFullYear(), day.getMonth(), invoice.card.dueDay);
    if (day.getDate() !== dueDay) continue;

    processedInvoices.add(invoice.id);
    items.push({
      id: `invoice-${invoice.id}-${dateKey}`,
      type: "invoice",
      label:
        invoice.status === "PAGA"
          ? `Fatura ${invoice.card.name} (paga)`
          : `Fatura ${invoice.card.name}`,
      amount: invoiceEffectiveAmount(invoice),
      card: { name: invoice.card.name, color: invoice.card.color },
      source: "invoice",
    });
  }

  for (const transaction of data.miscTransactions) {
    if (toDateKeyFromDb(transaction.date) !== dateKey) continue;

    items.push({
      id: transaction.id,
      type: "misc_expense",
      label: transaction.description,
      amount: transaction.amount,
      category: transaction.category
        ? { name: transaction.category.name, color: transaction.category.color }
        : null,
      card: transaction.card ? { name: transaction.card.name, color: transaction.card.color } : null,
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
