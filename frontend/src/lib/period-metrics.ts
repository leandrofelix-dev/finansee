import type { PeriodIncomeReceipt } from "@/lib/income-receipts";
import {
  totalOutflowsForPeriod,
  type PeriodOutflowReceipt,
} from "@/lib/period-outflows";

export type PeriodMetricTotals = {
  incomeTotal: number;
  expenseTotal: number;
  projectedTotal: number;
  dailyAllowance: number;
};

/** Single source of truth for dashboard period cards: entradas − saídas. */
export function computePeriodMetricTotals(input: {
  incomeReceipts: PeriodIncomeReceipt[];
  expenseReceipts: PeriodOutflowReceipt[];
  daysRemaining: number;
}): PeriodMetricTotals {
  const incomeTotal = input.incomeReceipts.reduce((sum, receipt) => sum + receipt.amount, 0);
  const expenseTotal = totalOutflowsForPeriod(input.expenseReceipts);
  const projectedTotal = incomeTotal - expenseTotal;
  const days = Math.max(1, input.daysRemaining);
  const dailyAllowance = Math.max(0, projectedTotal) / days;

  return {
    incomeTotal,
    expenseTotal,
    projectedTotal,
    dailyAllowance,
  };
}
