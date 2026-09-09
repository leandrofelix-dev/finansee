export type CalendarDayItem = {
  id: string;
  type: "income" | "fixed_expense" | "installment" | "invoice" | "misc_expense" | "reserve_aporte";
  label: string;
  amount: number;
  category?: { name: string; color: string; icon?: string } | null;
  card?: { name: string; color: string } | null;
  source: "income" | "fixed_expense" | "installment" | "invoice" | "transaction" | "reserve_aporte";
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

export function normalizeDateKey(value: string) {
  return value.slice(0, 10);
}

export function parseDateKeyLocal(dateKey: string) {
  const [year, month, day] = normalizeDateKey(dateKey).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function getNextFinancialPeriodStartKey(period: CalendarFinancialPeriod) {
  const end = parseDateKeyLocal(period.end);
  const next = new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1);
  return toDateKey(next.getFullYear(), next.getMonth() + 1, next.getDate());
}

export function isFinancialPeriodStartCell(dateKey: string, period: CalendarFinancialPeriod) {
  const normalized = normalizeDateKey(dateKey);
  return (
    normalized === normalizeDateKey(period.start) ||
    normalized === getNextFinancialPeriodStartKey(period)
  );
}

export function isFinancialPeriodEndCell(dateKey: string, period: CalendarFinancialPeriod) {
  return normalizeDateKey(dateKey) === normalizeDateKey(period.end);
}

export function isDateInFinancialPeriod(dateKey: string, period: CalendarFinancialPeriod) {
  const normalized = normalizeDateKey(dateKey);
  return normalized >= normalizeDateKey(period.start) && normalized <= normalizeDateKey(period.end);
}
