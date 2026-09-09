import { describe, expect, it } from "vitest";
import { ageFromBirthDate } from "../../src/domain/retirement/age.js";
import {
  canCoast,
  contributingMonthsInYear,
  futureValue,
  growYear,
  projectCoastFire,
  requiredAnnualContribution,
  requiredCoastWealth,
  scenarioRates,
  simulateCoastFire,
  targetWealth,
} from "../../src/domain/retirement/coast-fire.js";

describe("ageFromBirthDate", () => {
  it("calculates age from the registered birth date", () => {
    expect(ageFromBirthDate("1991-09-01", new Date(2026, 8, 1))).toBe(35);
    expect(ageFromBirthDate("1991-09-02", new Date(2026, 8, 1))).toBe(34);
    expect(ageFromBirthDate("2000-01-01", new Date(2026, 0, 1))).toBe(26);
  });
});

describe("targetWealth", () => {
  it("divides annual desired income by the withdrawal rate", () => {
    expect(targetWealth(10_000, 0.04)).toBe(3_000_000);
  });
});

describe("growYear", () => {
  it("compounds with mid-year contribution convention", () => {
    const grown = growYear(100_000, 12_000, 0.04);
    expect(grown.aportes).toBe(12_000);
    expect(grown.rendimentos).toBe(4240);
    expect(grown.endWealth).toBe(116_240);
  });
});

describe("canCoast", () => {
  it("requires growth without contributions to reach the target", () => {
    expect(canCoast(700_000, 0.06, 25, 3_000_000)).toBe(true);
    expect(canCoast(100_000, 0.06, 25, 3_000_000)).toBe(false);
  });
});

describe("requiredAnnualContribution", () => {
  it("returns zero when current wealth already coasts to the target", () => {
    const needed = requiredCoastWealth(3_000_000, 0.04, 25);
    expect(
      requiredAnnualContribution({
        currentWealth: needed,
        targetCoastWealth: needed,
        years: 10,
        rate: 0.04,
      })
    ).toBe(0);
  });

  it("solves the contribution that reaches the required coast wealth", () => {
    const annual = requiredAnnualContribution({
      currentWealth: 100_000,
      targetCoastWealth: 450_000,
      years: 10,
      rate: 0.04,
    });
    const fvCurrent = futureValue(100_000, 0.04, 10);
    const fvAnnuity = annual * (1 + 0.04 / 2) * ((1.04 ** 10 - 1) / 0.04);
    expect(fvCurrent + fvAnnuity).toBeCloseTo(450_000, 4);
  });
});

describe("projectCoastFire", () => {
  it("marks Coast FIRE on the first year wealth can grow to the target unaided", () => {
    const result = projectCoastFire({
      currentAge: 25,
      currentYear: 2026,
      currentWealth: 100_000,
      monthlyContribution: 2_000,
      retirementAge: 60,
      realReturnRate: 0.06,
      targetWealth: 3_000_000,
      withdrawalRate: 0.04,
      minimumWage: 1_621,
    });

    expect(result.coastFire.atingido).toBe(true);
    expect(result.coastFire.ano).not.toBeNull();
    const coastIndex = result.projecao.findIndex((row) => row.coastFire);
    expect(coastIndex).toBeGreaterThan(0);
    const coast = result.projecao[coastIndex]!;
    const previous = result.projecao[coastIndex - 1]!;
    const yearsAfterCoast = 60 - coast.age;
    const yearsAfterPrevious = 60 - previous.age;
    expect(canCoast(coast.patrimonioFinal, 0.06, yearsAfterCoast, 3_000_000)).toBe(true);
    expect(canCoast(previous.patrimonioFinal, 0.06, yearsAfterPrevious, 3_000_000)).toBe(false);
    expect(result.projecao.filter((row) => row.year > coast.year).every((row) => !row.aportando)).toBe(
      true
    );
    expect(result.projecao.at(-1)?.aposentadoria).toBe(true);
    expect(result.projecao.at(-1)?.age).toBe(60);
    expect(result.projecao.at(-1)?.year).toBe(2061);
  });

  it("holds investment contributions until the emergency reserve is complete", () => {
    const result = projectCoastFire({
      currentAge: 30,
      currentYear: 2026,
      currentWealth: 100_000,
      monthlyContribution: 1_000,
      retirementAge: 40,
      realReturnRate: 0.04,
      targetWealth: 3_000_000,
      withdrawalRate: 0.04,
      minimumWage: 1_621,
      reserveRemaining: 8_000,
    });

    expect(contributingMonthsInYear(8, 1)).toBe(4);
    expect(result.projecao[1]?.aportes).toBe(4_000);
    expect(result.projecao[1]?.aportando).toBe(true);
    expect(result.projecao[2]?.aportes).toBe(12_000);
  });

  it("does not treat reaching the target at retirement as Coast FIRE", () => {
    const result = projectCoastFire({
      currentAge: 23,
      currentYear: 2026,
      currentWealth: 0,
      monthlyContribution: 1_500,
      retirementAge: 60,
      realReturnRate: 0.04,
      targetWealth: 1_500_000,
      withdrawalRate: 0.04,
      minimumWage: 1_621,
    });

    expect(result.aposentadoria.patrimonio).toBeGreaterThan(1_400_000);
    expect(result.coastFire.atingido).toBe(false);
    expect(result.projecao.some((row) => row.coastFire)).toBe(false);
  });

  it("identifies Coast FIRE immediately when current wealth already suffices", () => {
    const result = projectCoastFire({
      currentAge: 40,
      currentYear: 2026,
      currentWealth: 2_000_000,
      monthlyContribution: 1_000,
      retirementAge: 60,
      realReturnRate: 0.04,
      targetWealth: 1_500_000,
      withdrawalRate: 0.04,
      minimumWage: 1_621,
    });

    expect(result.coastFire.jaAtingido).toBe(true);
    expect(result.coastFire.ano).toBe(2026);
    expect(result.coastFire.idade).toBe(40);
    expect(result.projecao.every((row) => !row.aportando)).toBe(true);
  });
});

describe("simulateCoastFire", () => {
  it("converts desired income to target wealth and projected income", () => {
    const result = simulateCoastFire({
      currentAge: 30,
      currentYear: 2026,
      currentWealth: 200_000,
      monthlyContribution: 1_500,
      retirementAge: 60,
      realReturnRate: 0.04,
      withdrawalRate: 0.04,
      desiredMonthlyIncome: 10_000,
      minimumWage: 1_621,
    });

    expect(result.patrimonioAlvo).toBe(3_000_000);
    expect(result.salariosMinimosDesejados).toBeCloseTo(10_000 / 1_621, 4);
    expect(result.aposentadoria.rendaMensal).toBeCloseTo(
      (result.aposentadoria.patrimonio * 0.04) / 12,
      2
    );
    expect(result.cenarios.map((item) => item.id)).toEqual(["conservador", "base", "otimista"]);
  });

  it("computes the monthly contribution needed to hit Coast FIRE at a target age", () => {
    const result = simulateCoastFire({
      currentAge: 25,
      currentYear: 2026,
      currentWealth: 80_000,
      monthlyContribution: 0,
      retirementAge: 60,
      realReturnRate: 0.05,
      withdrawalRate: 0.04,
      desiredMonthlyIncome: 8_000,
      minimumWage: 1_621,
      targetCoastAge: 35,
    });

    expect(result.aporteMensalNecessario).toBeGreaterThan(0);
    expect(result.coastFire.atingido).toBe(true);
    expect(result.coastFire.idade).toBe(35);
    const coastRow = result.projecao.find((row) => row.coastFire);
    expect(coastRow?.age).toBe(35);
  });

  it("uses ±2 p.p. around the user rate for conservative/optimistic scenarios", () => {
    expect(scenarioRates(0.04)).toEqual({ conservador: 0.02, base: 0.04, otimista: 0.06 });
    expect(scenarioRates(0.03).conservador).toBe(0.02);
  });
});
