import { describe, expect, it } from "vitest";
import {
  buildFinanceHealthAdvice,
  computeFinanceScore,
} from "@/components/organismos/dashboard/FinanceScore";

describe("computeFinanceScore", () => {
  const income = 5500;

  it("rates higher projection better than lower projection", () => {
    const lower = computeFinanceScore(656.34, 0, income);
    const higher = computeFinanceScore(1639.03, 0, income);

    expect(higher.score).toBeGreaterThan(lower.score);
  });

  it("does not grant Excelente with strong projection but weak reserve", () => {
    const result = computeFinanceScore(1639.03, 8000, income);

    expect(result.label).not.toBe("Excelente");
    expect(result.score).toBeLessThan(92);
  });

  it("requires solid projection and reserve for Excelente", () => {
    const result = computeFinanceScore(2000, 33000, income);

    expect(result.label).toBe("Excelente");
    expect(result.score).toBeGreaterThanOrEqual(92);
  });

  it("treats negative projection as Péssimo or Ruim even with reserve", () => {
    const result = computeFinanceScore(-220.05, 15000, income);

    expect(result.score).toBeLessThanOrEqual(48);
    expect(["Péssimo", "Ruim"]).toContain(result.label);
    expect(result.hint).toMatch(/negativa/i);
  });

  it("adds points when emergency reserve exists and projection is positive", () => {
    const withoutReserve = computeFinanceScore(1000, 0, income);
    const withReserve = computeFinanceScore(1000, 11000, income);

    expect(withReserve.score).toBeGreaterThan(withoutReserve.score);
  });

  it("penalizes negative projection", () => {
    const result = computeFinanceScore(-500, 5000, income);

    expect(result.score).toBeLessThan(35);
    expect(result.label).toBe("Péssimo");
    expect(result.hint).toMatch(/negativa/i);
  });

  it("covers all five score labels", () => {
    expect(computeFinanceScore(2000, 33000, income).label).toBe("Excelente");
    expect(computeFinanceScore(1200, 18000, income).label).toBe("Bom");
    expect(computeFinanceScore(656.34, 8000, income).label).toBe("Regular");
    expect(computeFinanceScore(200, 1000, income).label).toBe("Ruim");
    expect(computeFinanceScore(-800, 0, income).label).toBe("Péssimo");
  });
});

describe("buildFinanceHealthAdvice", () => {
  const income = 5500;

  it("suggests closing the period positive when projection is negative", () => {
    const advice = buildFinanceHealthAdvice({
      dailySpendingAllowance: 0,
      label: "Ruim",
      periodDays: 30,
      projected: -220.05,
      reserveAmount: 15000,
      score: 40,
      spendableIncome: income,
    });

    expect(advice.factors).toHaveLength(2);
    expect(advice.tips.some((tip) => tip.title === "Feche o período no positivo")).toBe(true);
    expect(advice.tips.some((tip) => tip.description.includes("R$"))).toBe(true);
  });

  it("includes daily spending guidance when allowance exists", () => {
    const advice = buildFinanceHealthAdvice({
      dailySpendingAllowance: 42.5,
      label: "Regular",
      periodDays: 30,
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
      label: "Regular",
      periodDays: 30,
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
    expect(reserveFactor?.detail).toMatch(/meta configurada/);
    expect(reserveFactor?.detail).toMatch(/6 meses · \+20%/);
  });
});
