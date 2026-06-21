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

export function isDateInFinancialPeriod(dateKey: string, period: CalendarFinancialPeriod) {
  return dateKey >= period.start && dateKey <= period.end;
}
