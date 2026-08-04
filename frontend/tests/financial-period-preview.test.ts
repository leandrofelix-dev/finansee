import { describe, expect, it } from "vitest";
import {
  computeReserveTargetPreview,
  formatPeriodLabel,
  getFinancialPeriodRange,
} from "@/lib/financial-period-preview";

/**
 * Fixtures mirror `api/tests/domain/financial-flow.test.ts` (`getFinancialPeriodRange`)
 * and `api/src/domain/user/preferences.ts` (`computeEmergencyReserveTarget`).
 */
describe("financial-period-preview (API lockstep)", () => {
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
  });

  it("mirrors computeEmergencyReserveTarget targetAmount", () => {
    // essentialFixed=2000, months=6, margin=20% → 2000 * 1.2 * 6 = 14400
    expect(computeReserveTargetPreview(2000, 6, 20)).toBe(14400);
    expect(computeReserveTargetPreview(0, 6, 20)).toBe(0);
    expect(computeReserveTargetPreview(1000, 3, 0)).toBe(3000);
  });
});
