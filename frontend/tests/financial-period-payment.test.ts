import { describe, expect, it, vi } from "vitest";
import { getFinancialPeriodPaymentKey } from "@/lib/financial-period-payment";

describe("getFinancialPeriodPaymentKey", () => {
  it("derives month/year from period start", () => {
    expect(getFinancialPeriodPaymentKey({ inicio: "2026-06-10" })).toEqual({
      mes: 6,
      ano: 2026,
    });
  });

  it("falls back to current date when period is missing", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-03-15T12:00:00"));

    expect(getFinancialPeriodPaymentKey(null)).toEqual({ mes: 3, ano: 2026 });

    vi.useRealTimers();
  });
});
