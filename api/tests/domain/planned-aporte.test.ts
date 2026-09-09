import { describe, expect, it } from "vitest";
import { allocatePlannedAporte, computeEmergencyReserveTarget, plannedMonthlyAportesTotal } from "../../src/domain/user/preferences.js";

describe("allocatePlannedAporte", () => {
  it("sends the whole monthly amount to the reserve until the target is met", () => {
    expect(
      allocatePlannedAporte({
        monthlyTotal: 1500,
        currentReserve: 3_000,
        reserveTarget: 9_000,
      })
    ).toEqual({
      monthlyTotal: 1500,
      toReserve: 1500,
      toInvestments: 0,
      remaining: 6_000,
      complete: false,
      monthsUntilComplete: 4,
    });
  });

  it("sends the whole monthly amount to investments after the reserve is complete", () => {
    expect(
      allocatePlannedAporte({
        monthlyTotal: 1500,
        currentReserve: 9_000,
        reserveTarget: 9_000,
      })
    ).toEqual({
      monthlyTotal: 1500,
      toReserve: 0,
      toInvestments: 1500,
      remaining: 0,
      complete: true,
      monthsUntilComplete: 0,
    });
  });

  it("keeps leftover on the reserve when the monthly amount overshoots the gap", () => {
    expect(
      allocatePlannedAporte({
        monthlyTotal: 2000,
        currentReserve: 8_500,
        reserveTarget: 9_000,
      })
    ).toMatchObject({
      toReserve: 2000,
      toInvestments: 0,
      complete: false,
      monthsUntilComplete: 1,
    });
  });
});

describe("plannedMonthlyAportesTotal", () => {
  it("sums the stored reserve and investment fields", () => {
    expect(
      plannedMonthlyAportesTotal({
        plannedReserveContribution: 400,
        plannedMonthlyContribution: 1_500,
      })
    ).toBe(1_900);
  });
});

describe("computeEmergencyReserveTarget", () => {
  it("uses committed living costs, not only essential fixed expenses", () => {
    const result = computeEmergencyReserveTarget({
      fixedProjected: 1_000,
      emergencyReserveContribution: 0,
      installmentProjected: 400,
      debtProjected: 200,
      invoiceProjected: 3_800,
      months: 6,
      marginPercent: 20,
    });

    expect(result.essentialFixed).toBe(5_400);
    expect(result.monthlyBaseline).toBe(6_480);
    expect(result.targetAmount).toBe(38_880);
  });

  it("excludes the tagged reserve contribution from the living-cost base", () => {
    const result = computeEmergencyReserveTarget({
      fixedProjected: 2_000,
      emergencyReserveContribution: 500,
      installmentProjected: 0,
      debtProjected: 0,
      invoiceProjected: 0,
      months: 3,
      marginPercent: 20,
    });

    expect(result.essentialFixed).toBe(1_500);
    expect(result.targetAmount).toBe(5_400);
  });
});
