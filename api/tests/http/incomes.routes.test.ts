import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_INCOME_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  entrada: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

import { incomesRouter } from "../../src/http/routes/v1/incomes.routes.js";

const app = createRouterTestApp(incomesRouter, "/api/v1/incomes");

const incomeRecord = {
  id: TEST_INCOME_ID,
  usuarioId: TEST_USER.id,
  descricao: "Salário",
  valor: 8000,
  recorrente: true,
  tipoRecorrencia: "MENSAL",
  diaRecorrencia: 5,
  mesRecorrencia: null,
  quantidadeRecorrencias: null,
  data: new Date("2026-01-05"),
  dataFim: null,
  observacoes: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("incomes routes", () => {
  it("GET / lists incomes with recurrence label", async () => {
    prismaMock.entrada.findMany.mockResolvedValue([incomeRecord]);

    const response = await request(app).get("/api/v1/incomes");

    expect(response.status).toBe(200);
    expect(response.body.data[0].recurrenceLabel).toMatch(/Mensal · dia 5/);
  });

  it("GET / rejects invalid recurrence filter", async () => {
    const response = await request(app).get("/api/v1/incomes?type=INVALID");

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Invalid recurrence type filter");
  });

  it("POST / creates isolated income", async () => {
    prismaMock.entrada.create.mockResolvedValue({
      ...incomeRecord,
      recorrente: false,
      tipoRecorrencia: "NENHUMA",
    });

    const response = await request(app).post("/api/v1/incomes").send({
      descricao: "Bônus",
      valor: 1500,
      recorrente: false,
      tipoRecorrencia: "NENHUMA",
      data: "2026-06-20",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.descricao).toBe("Salário");
  });

  it("POST / rejects invalid income data", async () => {
    const response = await request(app).post("/api/v1/incomes").send({
      descricao: "Bad",
      valor: 100,
      recorrente: true,
      tipoRecorrencia: "SEMANAL",
      diaRecorrencia: 9,
      data: "2026-06-01",
    });

    expect(response.status).toBe(400);
  });

  it("PUT /:id updates income", async () => {
    prismaMock.entrada.update.mockResolvedValue({ ...incomeRecord, valor: 8500 });

    const response = await request(app).put(`/api/v1/incomes/${TEST_INCOME_ID}`).send({
      descricao: "Salário",
      valor: 8500,
      recorrente: true,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
      data: "2026-01-05",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valor).toBe(8500);
  });

  it("DELETE /:id removes income", async () => {
    prismaMock.entrada.delete.mockResolvedValue(incomeRecord);

    const response = await request(app).delete(`/api/v1/incomes/${TEST_INCOME_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
