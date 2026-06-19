export type CalendarDayItem = {
  id: string;
  type:
    | "income"
    | "transaction_inflow"
    | "transaction_outflow"
    | "fixed_expense"
    | "installment"
    | "debt"
    | "invoice";
  label: string;
  amount: number;
  category?: { name: string; color: string } | null;
  card?: { name: string; color: string } | null;
  source: "income" | "transaction" | "fixed_expense" | "installment" | "debt" | "invoice";
};

export type CalendarDaySummary = {
  date: string;
  income: number;
  expense: number;
  balance: number;
  items: CalendarDayItem[];
};

export type CalendarMonthData = {
  year: number;
  month: number;
  days: CalendarDaySummary[];
  totals: { income: number; expense: number; balance: number };
};

export function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
