import { afterEach, describe, expect, it, vi } from "vitest";
import {
  currentFinancialPeriodMonth,
  dashboardReferenceDateForMonth,
  financialPeriodMonth,
  readPinnedFinancialPeriod,
  shiftFinancialPeriodMonth,
  writePinnedFinancialPeriod,
} from "@/lib/financial-period-navigation";

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("financial-period-navigation", () => {
  it("uses the cycle's start month rather than an offset from today", () => {
    expect(financialPeriodMonth("2026-06-12")).toBe("2026-06");
    expect(dashboardReferenceDateForMonth("2026-06")).toBe("2026-06-30");
    expect(dashboardReferenceDateForMonth(null)).toBeUndefined();
  });

  it("can select a cycle starting at the end of a short month", () => {
    expect(shiftFinancialPeriodMonth("2027-01", 1)).toBe("2027-02");
    expect(dashboardReferenceDateForMonth("2027-02")).toBe("2027-02-28");
    expect(dashboardReferenceDateForMonth("2028-02")).toBe("2028-02-29");
    expect(shiftFinancialPeriodMonth("2027-01", -1)).toBe("2026-12");
  });

  it("identifies the current cycle in the financial timezone", () => {
    expect(currentFinancialPeriodMonth(12, new Date("2027-01-12T02:00:00Z"))).toBe("2026-12");
    expect(currentFinancialPeriodMonth(12, new Date("2027-01-12T03:00:00Z"))).toBe("2027-01");
  });

  it("rejects stale stored values and handles blocked local storage", () => {
    window.localStorage.setItem("finansee.dashboard.pinned-period:account", "2026-13");
    expect(readPinnedFinancialPeriod("account")).toBeNull();
    expect(dashboardReferenceDateForMonth("2026-1")).toBeUndefined();
    expect(dashboardReferenceDateForMonth("2026-00")).toBeUndefined();

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage unavailable", "SecurityError");
    });
    expect(readPinnedFinancialPeriod("account")).toBeNull();
    expect(writePinnedFinancialPeriod("account", "2026-05")).toBe(false);
  });
});
