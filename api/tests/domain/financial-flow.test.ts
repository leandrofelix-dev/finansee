import { describe, expect, it } from "vitest";
import {
  formatPeriodLabel,
  getFinancialPeriodRange,
  getPeriodPaymentKey,
} from "../../src/domain/finance/financial-period.js";
import { computeInvoiceExpectedAmount, invoiceEffectiveAmount } from "../../src/domain/invoice/index.js";

describe("getFinancialPeriodRange", () => {
  it("uses start day crossing months", () => {
    const period = getFinancialPeriodRange(5, new Date(2026, 5, 20));
    expect(period.start.getDate()).toBe(5);
    expect(period.start.getMonth()).toBe(5);
    expect(period.end.getDate()).toBe(4);
    expect(period.end.getMonth()).toBe(6);
  });

  it("clamps day 31 on short months", () => {
    const period = getFinancialPeriodRange(31, new Date(2026, 1, 15));
    expect(period.start.getDate()).toBe(31);
    expect(period.start.getMonth()).toBe(0);
    expect(period.end.getDate()).toBe(27);
    expect(period.end.getMonth()).toBe(1);
  });

  it("formats period label", () => {
    const period = getFinancialPeriodRange(5, new Date(2026, 5, 20));
    expect(formatPeriodLabel(period)).toMatch(/05\/06/);
    expect(getPeriodPaymentKey(period)).toEqual({ month: 6, year: 2026 });
  });
});

describe("computeInvoiceExpectedAmount", () => {
  it("sums card installments due in billing month", () => {
    const amount = computeInvoiceExpectedAmount("card-1", 6, 2026, 15, [
      {
        id: "i1",
        cardId: "card-1",
        paymentMethod: "CARD",
        startDate: new Date(2026, 4, 10),
        currentInstallment: 1,
        totalInstallments: 6,
        amountPerInstallment: 200,
      },
      {
        id: "i2",
        cardId: "card-1",
        paymentMethod: "CASH",
        startDate: new Date(2026, 4, 10),
        currentInstallment: 1,
        totalInstallments: 3,
        amountPerInstallment: 100,
      },
    ]);

    expect(amount).toBe(200);
  });
});

describe("invoiceEffectiveAmount", () => {
  it("prefers real amount when overridden", () => {
    expect(
      invoiceEffectiveAmount({
        realAmount: 900,
        expectedAmount: 1200,
        realAmountOverridden: true,
      })
    ).toBe(900);
  });

  it("falls back to expected amount", () => {
    expect(
      invoiceEffectiveAmount({
        realAmount: 0,
        expectedAmount: 1200,
        realAmountOverridden: false,
      })
    ).toBe(1200);
  });
});
