import { describe, expect, it } from "vitest";
import {
  buildFinanceHealthAdvice,
  computeFinanceScore,
  FINANCE_HEALTH_WEIGHTS,
  scoreCarga,
  scoreFolga,
  scoreReserva,
  type FinanceHealthInput,
} from "@/components/organismos/dashboard/FinanceScore";

function baseInput(overrides: Partial<FinanceHealthInput> = {}): FinanceHealthInput {
  return {
    availableForMisc: 500,
    committedOutflows: 2500,
    daysRemaining: 20,
    periodDays: 30,
    projected: 1200,
    reserveAmount: 0,
    reserveTargetAmount: null,
    spendableIncome: 5500,
    ...overrides,
  };
}

describe("topic scorers", () => {
  it("scores folga higher for larger surplus ratio", () => {
    expect(scoreFolga(1639.03, 5500)).toBeGreaterThan(scoreFolga(656.34, 5500));
  });

  it("scores carga lower when committed share of income rises", () => {
    expect(scoreCarga(2000, 5500)).toBeGreaterThan(scoreCarga(4500, 5500));
  });

  it("scores reserva against configured target", () => {
    expect(scoreReserva(10000, 5500, 10000)).toBe(100);
    expect(scoreReserva(5000, 5500, 10000)).toBe(50);
    expect(scoreReserva(0, 5500, 10000)).toBe(0);
  });

  it("scores reserva higher when evolution shows consistent growth toward the target", () => {
    const stagnant = scoreReserva(8000, 5500, 23688);
    const growing = scoreReserva(8000, 5500, 23688, [
      { data: "2026-06-01T12:00:00.000Z", saldo: 2000 },
      { data: "2026-07-01T12:00:00.000Z", saldo: 4000 },
      { data: "2026-08-01T12:00:00.000Z", saldo: 6000 },
      { data: "2026-09-01T12:00:00.000Z", saldo: 8000 },
    ], { targetMonths: 6 });

    expect(stagnant).toBeLessThan(40);
    expect(growing).toBeGreaterThan(stagnant);
    expect(growing).toBeGreaterThan(50);
  });

  it("penalizes reserva score when evolution is declining", () => {
    const stable = scoreReserva(8000, 5500, 23688);
    const declining = scoreReserva(8000, 5500, 23688, [
      { data: "2026-06-01T12:00:00.000Z", saldo: 14000 },
      { data: "2026-07-01T12:00:00.000Z", saldo: 12000 },
      { data: "2026-08-01T12:00:00.000Z", saldo: 10000 },
      { data: "2026-09-01T12:00:00.000Z", saldo: 8000 },
    ], { targetMonths: 6 });

    expect(declining).toBeLessThan(stable);
  });
});

describe("computeFinanceScore", () => {
  const income = 5500;

  it("uses weighted topics that sum to the final score", () => {
    const result = computeFinanceScore(
      baseInput({
        projected: 1639.03,
        reserveAmount: 8000,
        spendableIncome: income,
      })
    );

    const weighted = result.topics.reduce((sum, topic) => sum + topic.contribution, 0);
    expect(result.score).toBe(Math.round(weighted));
    expect(result.topics).toHaveLength(3);
    expect(result.topics.map((topic) => topic.weight).sort()).toEqual(
      [
        FINANCE_HEALTH_WEIGHTS.carga,
        FINANCE_HEALTH_WEIGHTS.folga,
        FINANCE_HEALTH_WEIGHTS.reserva,
      ].sort()
    );
  });

  it("rates higher projection better than lower projection", () => {
    const lower = computeFinanceScore(baseInput({ projected: 656.34, spendableIncome: income }));
    const higher = computeFinanceScore(baseInput({ projected: 1639.03, spendableIncome: income }));

    expect(higher.score).toBeGreaterThan(lower.score);
  });

  it("does not grant Excelente with strong projection but weak reserve", () => {
    const result = computeFinanceScore(
      baseInput({
        projected: 1639.03,
        reserveAmount: 8000,
        spendableIncome: income,
      })
    );

    expect(result.label).not.toBe("Excelente");
    expect(result.score).toBeLessThan(92);
  });

  it("requires solid projection and reserve for Excelente", () => {
    const result = computeFinanceScore(
      baseInput({
        availableForMisc: 1800,
        committedOutflows: 2000,
        projected: 2000,
        reserveAmount: 33000,
        reserveTargetAmount: 16500,
        spendableIncome: income,
      })
    );

    expect(result.label).toBe("Excelente");
    expect(result.score).toBeGreaterThanOrEqual(92);
  });

  it("penalizes negative projection without an artificial hard cap at 48", () => {
    const result = computeFinanceScore(
      baseInput({
        projected: -220.05,
        reserveAmount: 15000,
        reserveTargetAmount: 16500,
        spendableIncome: income,
      })
    );

    expect(result.hint).toMatch(/negativa/i);
    expect(result.topics.find((topic) => topic.id === "folga")?.score).toBeLessThan(40);
  });

  it("adds points when emergency reserve exists and projection is positive", () => {
    const withoutReserve = computeFinanceScore(
      baseInput({ projected: 1000, reserveAmount: 0, spendableIncome: income })
    );
    const withReserve = computeFinanceScore(
      baseInput({ projected: 1000, reserveAmount: 11000, spendableIncome: income })
    );

    expect(withReserve.score).toBeGreaterThan(withoutReserve.score);
  });

  it("covers all five score labels", () => {
    expect(
      computeFinanceScore(
        baseInput({
          availableForMisc: 1800,
          committedOutflows: 2000,
          projected: 2000,
          reserveAmount: 33000,
          reserveTargetAmount: 16500,
          spendableIncome: income,
        })
      ).label
    ).toBe("Excelente");

    expect(
      computeFinanceScore(
        baseInput({
          committedOutflows: 2800,
          projected: 1200,
          reserveAmount: 18000,
          reserveTargetAmount: 16500,
          spendableIncome: income,
        })
      ).label
    ).toBe("Bom");

    expect(
      computeFinanceScore(
        baseInput({
          committedOutflows: 3200,
          projected: 656.34,
          reserveAmount: 8000,
          spendableIncome: income,
        })
      ).label
    ).toBe("Regular");

    expect(
      computeFinanceScore(
        baseInput({
          availableForMisc: 200,
          committedOutflows: 3800,
          projected: 350,
          reserveAmount: 2500,
          spendableIncome: income,
        })
      ).label
    ).toBe("Ruim");

    expect(
      computeFinanceScore(
        baseInput({
          availableForMisc: 0,
          committedOutflows: 5000,
          projected: -800,
          reserveAmount: 0,
          spendableIncome: income,
        })
      ).label
    ).toBe("Péssimo");
  });
});

describe("buildFinanceHealthAdvice", () => {
  const income = 5500;

  it("exposes three weighted factors with topic scores out of 100", () => {
    const scored = computeFinanceScore(
      baseInput({
        projected: -220.05,
        reserveAmount: 15000,
        spendableIncome: income,
      })
    );
    const advice = buildFinanceHealthAdvice({
      dailySpendingAllowance: 0,
      daysRemaining: 30,
      label: scored.label,
      projected: -220.05,
      reserveAmount: 15000,
      score: scored.score,
      spendableIncome: income,
      topics: scored.topics,
    });

    expect(advice.factors).toHaveLength(3);
    expect(advice.factors.every((factor) => factor.maxPoints === 100)).toBe(true);
    expect(advice.factors.reduce((sum, factor) => sum + factor.weightPercent, 0)).toBe(100);
    expect(advice.tips.some((tip) => tip.title === "Feche o período no positivo")).toBe(true);
  });

  it("includes daily spending guidance when allowance exists", () => {
    const advice = buildFinanceHealthAdvice({
      dailySpendingAllowance: 42.5,
      daysRemaining: 30,
      label: "Regular",
      projected: 1200,
      reserveAmount: 8000,
      score: 65,
      spendableIncome: income,
    });

    expect(advice.tips.some((tip) => tip.title === "Use a média diária como teto")).toBe(true);
  });

  it("uses configured reserve target instead of 3 months of income", () => {
    const advice = buildFinanceHealthAdvice({
      dailySpendingAllowance: 0,
      daysRemaining: 30,
      label: "Regular",
      projected: 1200,
      reserveAmount: 5000,
      reserveTarget: {
        marginPercent: 20,
        months: 6,
        progress: 5000 / 19354.32,
        remaining: 14354.32,
        targetAmount: 19354.32,
      },
      score: 65,
      spendableIncome: income,
    });

    const tip = advice.tips.find((item) => item.title === "Fortaleça a reserva de emergência");
    expect(tip?.description).toMatch(/Meta: R\$\s*19\.354,32 \(6 meses · \+20%\)/);
    expect(tip?.description).toMatch(/Faltam cerca de R\$\s*14\.354,32/);
    expect(tip?.description).not.toMatch(/3 meses da renda/);

    const reserveFactor = advice.factors.find((factor) => factor.label === "Reserva de emergência");
    expect(reserveFactor?.detail).toMatch(/abaixo da meta/);
    expect(reserveFactor?.detail).toMatch(/6 meses · \+20%/);
    expect(reserveFactor?.weightPercent).toBe(25);
  });
});
