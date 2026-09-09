import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createRouterTestApp, TEST_USER } from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  movimentacao: { findMany: vi.fn().mockResolvedValue([]) },
  categoria: { findMany: vi.fn().mockResolvedValue([]) },
  entrada: { findMany: vi.fn().mockResolvedValue([]) },
  cartao: { findMany: vi.fn().mockResolvedValue([]) },
  despesaFixa: { findMany: vi.fn().mockResolvedValue([]) },
  compraParcelada: { findMany: vi.fn().mockResolvedValue([]) },
  faturaCartao: { findMany: vi.fn().mockResolvedValue([]) },
  divida: { findMany: vi.fn().mockResolvedValue([]) },
}));

const snapshotMock = vi.hoisted(() => ({
  month: { start: new Date("2026-06-01"), end: new Date("2026-06-30") },
  period: { start: new Date("2026-06-01"), end: new Date("2026-06-30") },
  periodLabel: "Jun/2026",
  financialPeriodStartDay: 1,
  daysRemaining: 15,
  periodDays: 30,
  spendableIncome: 8000,
  incomeToDate: 8000,
  fixedProjected: 2000,
  installmentProjected: 500,
  remainingInstallment: 300,
  debtProjected: 0,
  invoiceProjected: 1500,
  outflowToDate: 1000,
  outflowsToDate: 1000,
  balanceNow: 7000,
  projectedMonthEnd: 4000,
  availableForMisc: 1500,
  miscDailyAllowance: 100,
  miscSpentToDate: 200,
  healthyDailySpend: 80,
  workflowSteps: [],
  categoryAllocations: [],
  monthlyDebts: [],
  invoices: [],
  transactions: [],
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/finance/index.js", () => ({
  getFinancialSnapshot: vi.fn().mockImplementation((_userId: string, referenceDate?: Date) =>
    Promise.resolve({
      ...snapshotMock,
      periodLabel: referenceDate?.getMonth() === 6 ? "Jul/2026" : snapshotMock.periodLabel,
    })
  ),
  getMonthlyCashflow: vi.fn().mockResolvedValue([{ month: "2026-06", income: 8000, expense: 4000 }]),
  getCalendarMonth: vi.fn().mockResolvedValue({
    year: 2026,
    month: 6,
    days: [],
    totals: { income: 0, expense: 0, balance: 0 },
    financialPeriod: { start: "2026-06-01", end: "2026-06-30", label: "Jun/2026", startDay: 1 },
    periodTotals: { income: 0, expense: 0, balance: 0 },
    periodDays: [],
  }),
}));

vi.mock("../../src/domain/patrimony/patrimony.js", () => ({
  getPatrimonyTotals: vi.fn().mockResolvedValue({
    reservaEmergencia: 5000,
    outrosInvestimentos: 10000,
    totalPatrimonio: 15000,
  }),
  listInvestmentPositions: vi.fn().mockResolvedValue([
    { id: "inv-1", descricao: "Tesouro Selic", valor: 10000 },
  ]),
}));

vi.mock("../../src/domain/patrimony/patrimony-movements.js", () => ({
  getReserveEvolution: vi.fn().mockResolvedValue({
    saldoAtual: 5000,
    pontos: [{ data: "2026-06-01T00:00:00.000Z", mes: "jun. de 26", saldo: 5000 }],
  }),
}));

vi.mock("../../src/domain/user/preferences.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/domain/user/preferences.js")>();
  return {
    ...actual,
    getUserPreferences: vi.fn().mockResolvedValue({
      financialPeriodStartDay: 1,
      emergencyReserveTargetMonths: 3,
      emergencyReserveMarginPercent: 20,
      accentColor: null,
    }),
  };
});

import { aggregatesRouter } from "../../src/http/routes/v1/aggregates.routes.js";

const app = createRouterTestApp(aggregatesRouter, "/api/v1");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("aggregates routes", () => {
  it("GET /dashboard returns dashboard payload", async () => {
    const response = await request(app).get("/api/v1/dashboard");

    expect(response.status).toBe(200);
    expect(response.body.data.totais.rendaDisponivel).toBe(8000);
    expect(response.body.data.totais.totalPatrimonio).toBe(15000);
    expect(response.body.data.totais.metaReservaMeses).toBe(3);
    expect(response.body.data.totais.metaReservaMargemPercent).toBe(20);
    expect(response.body.data.totais.metaReservaValor).toBe(14400);
  });

  it("GET /dashboard accepts referenceDate query", async () => {
    const response = await request(app).get("/api/v1/dashboard?referenceDate=2026-07-15");

    expect(response.status).toBe(200);
    expect(response.body.data.periodo.rotulo).toBe("Jul/2026");
  });

  it("GET /dashboard rejects invalid referenceDate", async () => {
    const response = await request(app).get("/api/v1/dashboard?referenceDate=invalid");

    expect(response.status).toBe(400);
  });

  it("GET /calendar returns calendar month", async () => {
    const response = await request(app).get("/api/v1/calendar?year=2026&month=6");

    expect(response.status).toBe(200);
    expect(response.body.data.year).toBe(2026);
    expect(response.body.data.month).toBe(6);
  });

  it("GET /calendar rejects invalid month", async () => {
    const response = await request(app).get("/api/v1/calendar?year=2026&month=13");

    expect(response.status).toBe(400);
  });

  it("GET /search returns empty results without query", async () => {
    const response = await request(app).get("/api/v1/search");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it("GET /search aggregates matches", async () => {
    prismaMock.categoria.findMany.mockResolvedValue([
      { id: "cat-1", nome: "Mercado", cor: "#000", icone: "ShoppingCart" },
    ]);

    const response = await request(app).get("/api/v1/search?q=mercado");

    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data[0].resource).toBe("categories");
  });
});
