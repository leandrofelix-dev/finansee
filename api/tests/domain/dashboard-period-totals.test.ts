import { describe, expect, it } from "vitest";

import {
  computeMiscAllowance,
  invoiceEffectiveTotalForPeriod,
  invoiceIsDueInPeriod,
  invoicePaidTotalForPeriod,
  invoiceRemainingForPeriod,
} from "../../src/domain/finance/finance-period-helpers.js";
import { getFinancialPeriodRange } from "../../src/domain/finance/financial-period.js";

describe("dashboard period totals (API source of truth)", () => {
  const period = getFinancialPeriodRange(12, new Date(2026, 6, 20));
  // 12/07 – 11/08

  const invoices = [
    {
      cartaoId: "card-1",
      valorReal: 746.25,
      valorEsperado: 700,
      valorRealManual: true,
      status: "PAGA" as const,
      mes: 7,
      ano: 2026,
      cartao: { diaVencimento: 16 },
    },
    {
      cartaoId: "card-2",
      valorReal: 500,
      valorEsperado: 500,
      valorRealManual: false,
      status: "ABERTA" as const,
      mes: 7,
      ano: 2026,
      cartao: { diaVencimento: 17 },
    },
    {
      cartaoId: "card-3",
      valorReal: 339.28,
      valorEsperado: 339.28,
      valorRealManual: false,
      status: "ABERTA" as const,
      mes: 8,
      ano: 2026,
      cartao: { diaVencimento: 15 },
    },
  ];

  it("classifies invoices by due date inside the financial period", () => {
    expect(invoiceIsDueInPeriod(invoices[0]!, period)).toBe(true);
    expect(invoiceIsDueInPeriod(invoices[1]!, period)).toBe(true);
    expect(invoiceIsDueInPeriod(invoices[2]!, period)).toBe(false);
  });

  it("counts paid invoices in period total but not in remaining", () => {
    expect(invoicePaidTotalForPeriod(invoices, period)).toBeCloseTo(746.25, 2);
    expect(invoiceRemainingForPeriod(invoices, [], period)).toBeCloseTo(500, 2);
    expect(invoiceEffectiveTotalForPeriod(invoices, period)).toBeCloseTo(1246.25, 2);
    expect(
      invoicePaidTotalForPeriod(invoices, period) + invoiceRemainingForPeriod(invoices, [], period)
    ).toBeCloseTo(invoiceEffectiveTotalForPeriod(invoices, period), 2);
  });

  it("builds projection and daily allowance from the same period outflows", () => {
    const spendableIncome = 5000;
    const fixedProjected = 1540.9;
    const cashInstallmentProjected = 50;
    const debtProjected = 200;
    const invoicePeriodTotal = invoiceEffectiveTotalForPeriod(invoices, period);
    const miscOutflowInPeriod = 80;
    const reserveAporteAmount = 400;
    const periodOutflows =
      fixedProjected +
      cashInstallmentProjected +
      debtProjected +
      invoicePeriodTotal +
      miscOutflowInPeriod +
      reserveAporteAmount;

    const projectedMonthEnd = spendableIncome - periodOutflows;
    const allowance = computeMiscAllowance({
      spendableIncome,
      periodOutflows,
      inflowTransactions: 0,
      daysRemaining: 18,
    });

    expect(periodOutflows).toBeCloseTo(1540.9 + 50 + 200 + 1246.25 + 80 + 400, 2);
    expect(projectedMonthEnd).toBeCloseTo(spendableIncome - periodOutflows, 2);
    expect(allowance.availableForMisc).toBeCloseTo(Math.max(0, projectedMonthEnd), 2);
    expect(allowance.miscDailyAllowance).toBeCloseTo(allowance.availableForMisc / 18, 2);
  });
});
