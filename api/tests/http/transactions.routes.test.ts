import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CATEGORY_ID,
  TEST_INSTALLMENT_ID,
  TEST_TRANSACTION_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  movimentacao: {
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

import { transactionsRouter } from "../../src/http/routes/v1/transactions.routes.js";

const app = createRouterTestApp(transactionsRouter, "/api/v1/transactions");

const transactionRecord = {
  id: TEST_TRANSACTION_ID,
  usuarioId: TEST_USER.id,
  descricao: "Mercado",
  valor: 250,
  data: new Date("2026-06-15"),
  tipo: "SAIDA" as const,
  categoriaId: TEST_CATEGORY_ID,
  cartaoId: null,
  compraParceladaId: null,
  categoria: { id: TEST_CATEGORY_ID, nome: "Alimentação" },
  cartao: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("transactions routes", () => {
  it("GET / lists misc transactions by default filter", async () => {
    prismaMock.movimentacao.findMany.mockResolvedValue([transactionRecord]);

    const response = await request(app).get("/api/v1/transactions?miscOnly=true");

    expect(response.status).toBe(200);
    expect(response.body.data[0].descricao).toBe("Mercado");
    expect(prismaMock.movimentacao.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ compraParceladaId: null }),
      })
    );
  });

  it("POST / creates expense transaction", async () => {
    prismaMock.movimentacao.create.mockResolvedValue(transactionRecord);

    const response = await request(app).post("/api/v1/transactions").send({
      descricao: "Mercado",
      valor: 250,
      data: "2026-06-15",
      tipo: "SAIDA",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.descricao).toBe("Mercado");
    const createCall = prismaMock.movimentacao.create.mock.calls[0]?.[0];
    expect(createCall?.data.data.getFullYear()).toBe(2026);
    expect(createCall?.data.data.getMonth()).toBe(5);
    expect(createCall?.data.data.getDate()).toBe(15);
    expect(createCall?.data.data.getHours()).toBe(12);
  });

  it("POST / rejects installment link", async () => {
    const response = await request(app).post("/api/v1/transactions").send({
      descricao: "Bad",
      valor: 100,
      data: "2026-06-15",
      tipo: "SAIDA",
      compraParceladaId: TEST_INSTALLMENT_ID,
    });

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Misc transactions cannot be linked to installments");
  });

  it("PUT /:id updates transaction", async () => {
    prismaMock.movimentacao.update.mockResolvedValue({ ...transactionRecord, valor: 300 });

    const response = await request(app).put(`/api/v1/transactions/${TEST_TRANSACTION_ID}`).send({
      descricao: "Mercado",
      valor: 300,
      data: "2026-06-15",
      tipo: "SAIDA",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valor).toBe(300);
  });

  it("DELETE /:id removes transaction", async () => {
    prismaMock.movimentacao.delete.mockResolvedValue(transactionRecord);

    const response = await request(app).delete(`/api/v1/transactions/${TEST_TRANSACTION_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
