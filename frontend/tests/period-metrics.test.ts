import { describe, expect, it } from "vitest";

import { computePeriodMetricTotals } from "@/lib/period-metrics";
import type { PeriodIncomeReceipt } from "@/lib/income-receipts";
import type { PeriodOutflowReceipt } from "@/lib/period-outflows";

describe("computePeriodMetricTotals", () => {
  it("derives projection and daily allowance from the same income and expense totals", () => {
    const incomeReceipts: PeriodIncomeReceipt[] = [
      {
        description: "Salário",
        date: new Date(2026, 6, 12),
        amount: 6846.9,
        kind: "recorrente",
        resourceId: "inc-1",
        href: "/incomes",
      },
    ];
    const expenseReceipts: PeriodOutflowReceipt[] = [
      {
        description: "Fixos",
        date: new Date(2026, 6, 12),
        amount: 2688.1,
        kind: "fixo",
        paid: true,
        resourceId: "fix-1",
        href: "/fixed",
      },
      {
        description: "Fatura",
        date: new Date(2026, 6, 15),
        amount: 2128.55,
        kind: "fatura",
        paid: true,
        resourceId: "inv-1",
        href: "/invoices",
      },
      {
        description: "Parcela",
        date: new Date(2026, 6, 20),
        amount: 457.9,
        kind: "parcela",
        paid: false,
        resourceId: "inst-1",
        href: "/installments",
      },
    ];

    const metrics = computePeriodMetricTotals({
      incomeReceipts,
      expenseReceipts,
      daysRemaining: 18,
    });

    expect(metrics.incomeTotal).toBeCloseTo(6846.9, 2);
    expect(metrics.expenseTotal).toBeCloseTo(5274.55, 2);
    expect(metrics.projectedTotal).toBeCloseTo(1572.35, 2);
    expect(metrics.dailyAllowance).toBeCloseTo(1572.35 / 18, 2);
  });
});
