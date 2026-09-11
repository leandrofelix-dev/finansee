import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CATEGORY_ID,
  TEST_FIXED_EXPENSE_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  despesaFixa: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findFirst: vi.fn(),
    findFirstOrThrow: vi.fn(),
  },
}));

const getUserFinancialPeriod = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    period: { start: new Date("2026-06-01"), end: new Date("2026-06-30") },
    label: "Jun/2026",
    paymentKey: { month: 6, year: 2026 },
    startDay: 1,
  })
);

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/user/preferences.js", () => ({
  getUserFinancialPeriod,
}));

import { fixedExpensesRouter } from "../../src/http/routes/v1/fixed-expenses.routes.js";

const app = createRouterTestApp(fixedExpensesRouter, "/api/v1/fixed-expenses");

const fixedExpenseRecord = {
  id: TEST_FIXED_EXPENSE_ID,
  usuarioId: TEST_USER.id,
  descricao: "Aluguel",
  valor: 1800,
  diaVencimento: 5,
  diaRecorrencia: 5,
  mesRecorrencia: null,
  tipoRecorrencia: "MENSAL" as const,
  dataInicio: new Date("2026-01-05"),
  dataFim: null,
  ativo: true,
  categoriaId: TEST_CATEGORY_ID,
  categoria: { id: TEST_CATEGORY_ID, nome: "Moradia" },
  pagamentos: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fixed-expenses routes", () => {
  it("GET / lists fixed expenses with recurrence label", async () => {
    prismaMock.despesaFixa.findMany.mockResolvedValue([fixedExpenseRecord]);

    const response = await request(app).get("/api/v1/fixed-expenses");

    expect(response.status).toBe(200);
    expect(response.body.data[0].recurrenceLabel).toMatch(/Mensal · dia 5/);
    expect(prismaMock.despesaFixa.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({ pagamentos: true }),
      })
    );
  });

  it("POST / creates fixed expense", async () => {
    prismaMock.despesaFixa.create.mockResolvedValue(fixedExpenseRecord);

    const response = await request(app).post("/api/v1/fixed-expenses").send({
      descricao: "Aluguel",
      valor: 1800,
      diaVencimento: 5,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
      dataInicio: "2026-01-05",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.descricao).toBe("Aluguel");
  });

  it("PUT /:id updates fixed expense", async () => {
    prismaMock.despesaFixa.update.mockResolvedValue({ ...fixedExpenseRecord, valor: 1900 });

    const response = await request(app).put(`/api/v1/fixed-expenses/${TEST_FIXED_EXPENSE_ID}`).send({
      descricao: "Aluguel",
      valor: 1900,
      diaVencimento: 5,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
      dataInicio: "2026-01-05",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valor).toBe(1900);
  });

  it("DELETE /:id removes fixed expense", async () => {
    prismaMock.despesaFixa.delete.mockResolvedValue(fixedExpenseRecord);

    const response = await request(app).delete(`/api/v1/fixed-expenses/${TEST_FIXED_EXPENSE_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
