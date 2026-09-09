import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const getUserPreferences = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    financialPeriodStartDay: 1,
    emergencyReserveTargetMonths: 3,
    emergencyReserveMarginPercent: 20,
    accentColor: null,
    birthDate: "1991-01-01",
    retirementAge: 60,
    plannedMonthlyContribution: 2000,
    plannedReserveContribution: 0,
    desiredMonthlyIncome: 10000,
    realReturnRatePercent: 4,
    withdrawalRatePercent: 4,
    targetCoastAge: null,
  })
);

const updateUserPreferences = vi.hoisted(() =>
  vi.fn().mockImplementation((_id: string, input: Record<string, unknown>) =>
    Promise.resolve({
      financialPeriodStartDay: 1,
      emergencyReserveTargetMonths: 3,
      emergencyReserveMarginPercent: 20,
      accentColor: null,
      birthDate: "1991-01-01",
      retirementAge: input.retirementAge ?? 60,
      plannedMonthlyContribution: input.plannedMonthlyContribution ?? 2000,
      plannedReserveContribution: input.plannedReserveContribution ?? 0,
      desiredMonthlyIncome: input.desiredMonthlyIncome ?? 10000,
      realReturnRatePercent: input.realReturnRatePercent ?? 4,
      withdrawalRatePercent: input.withdrawalRatePercent ?? 4,
      targetCoastAge: input.targetCoastAge ?? null,
    })
  )
);

const getPatrimonyTotals = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    reservaEmergencia: 15_000,
    outrosInvestimentos: 120_000,
    totalPatrimonio: 135_000,
  })
);

const fetchMinimumWage = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    valor: 1621,
    consultadoEm: "2026-09-01T12:00:00.000Z",
    vigencia: "01/01/2026",
    fonte: "Banco Central do Brasil — SGS 1619 (salário mínimo)",
    fallback: false,
  })
);

const fetchSelic = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    valor: 14.75,
    consultadoEm: "2026-09-01T12:00:00.000Z",
    vigencia: "01/09/2026",
    fonte: "Banco Central do Brasil — SGS 432 (meta Selic)",
    fallback: false,
  })
);

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/domain/user/preferences.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/domain/user/preferences.js")>();
  return {
    ...actual,
    getUserPreferences,
    updateUserPreferences,
  };
});

const getFinancialSnapshot = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    fixedProjected: 2000,
    emergencyReserveAmount: 0,
  })
);

vi.mock("../../src/domain/finance/index.js", () => ({
  getFinancialSnapshot,
}));

vi.mock("../../src/domain/patrimony/patrimony.js", () => ({
  getPatrimonyTotals,
}));

vi.mock("../../src/domain/retirement/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/domain/retirement/index.js")>();
  return {
    ...actual,
    fetchMinimumWage,
    fetchSelic,
  };
});

import { retirementRouter } from "../../src/http/routes/v1/retirement.routes.js";

const app = createRouterTestApp(retirementRouter, "/api/v1/retirement");

beforeEach(() => {
  vi.clearAllMocks();
  getUserPreferences.mockResolvedValue({
    financialPeriodStartDay: 1,
    emergencyReserveTargetMonths: 3,
    emergencyReserveMarginPercent: 20,
    accentColor: null,
    birthDate: "1991-01-01",
    retirementAge: 60,
    plannedMonthlyContribution: 2000,
    plannedReserveContribution: 0,
    desiredMonthlyIncome: 10000,
    realReturnRatePercent: 4,
    withdrawalRatePercent: 4,
    targetCoastAge: null,
  });
});

describe("retirement routes", () => {
  it("GET /coast-fire simulates from investments and birth date", async () => {
    const response = await request(app).get("/api/v1/retirement/coast-fire");

    expect(response.status).toBe(200);
    expect(response.body.data.idadeAtual).toBeGreaterThanOrEqual(34);
    expect(response.body.data.idadeAtual).toBeLessThanOrEqual(36);
    expect(response.body.data.patrimonioInvestido).toBe(120_000);
    expect(response.body.data.reservaEmergencia).toBe(15_000);
    expect(response.body.data.reservaCompleta).toBe(true);
    expect(response.body.data.mesesAteAportesEmInvestimentos).toBe(0);
    expect(response.body.data.salarioMinimo.valor).toBe(1621);
    expect(response.body.data.selic.valor).toBe(14.75);
    expect(response.body.data.simulacao.patrimonioAlvo).toBe(3_000_000);
    expect(response.body.data.simulacao.coastFire).toBeDefined();
    expect(getPatrimonyTotals).toHaveBeenCalledWith(TEST_USER.id);
  });

  it("GET /coast-fire skips simulation when birth date is missing", async () => {
    getUserPreferences.mockResolvedValue({
      financialPeriodStartDay: 1,
      emergencyReserveTargetMonths: 3,
      emergencyReserveMarginPercent: 20,
      accentColor: null,
      birthDate: null,
      retirementAge: 60,
      plannedMonthlyContribution: 0,
      plannedReserveContribution: 0,
      desiredMonthlyIncome: 0,
      realReturnRatePercent: 4,
      withdrawalRatePercent: 4,
      targetCoastAge: null,
    });

    const response = await request(app).get("/api/v1/retirement/coast-fire");

    expect(response.status).toBe(200);
    expect(response.body.data.idadeAtual).toBeNull();
    expect(response.body.data.simulacao).toBeNull();
  });

  it("POST /coast-fire persists the plan and returns the inverse contribution", async () => {
    const response = await request(app).post("/api/v1/retirement/coast-fire").send({
      retirementAge: 60,
      monthlyContribution: 0,
      desiredMonthlyIncome: 8000,
      realReturnRatePercent: 5,
      withdrawalRatePercent: 4,
      targetCoastAge: 40,
    });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).toHaveBeenCalledWith(
      TEST_USER.id,
      expect.objectContaining({
        retirementAge: 60,
        desiredMonthlyIncome: 8000,
        targetCoastAge: 40,
      })
    );
    expect(response.body.data.simulacao.aporteMensalNecessario).toBeGreaterThan(0);
    expect(response.body.data.simulacao.coastFire.atingido).toBe(true);
  });

  it("POST /coast-fire skips persistence when persist is false", async () => {
    const response = await request(app).post("/api/v1/retirement/coast-fire").send({
      retirementAge: 60,
      monthlyContribution: 2000,
      desiredMonthlyIncome: 10000,
      realReturnRatePercent: 4,
      withdrawalRatePercent: 4,
      persist: false,
    });

    expect(response.status).toBe(200);
    expect(updateUserPreferences).not.toHaveBeenCalled();
  });
});
