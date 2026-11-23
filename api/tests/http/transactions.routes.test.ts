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
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const recalculateMock = vi.hoisted(() => ({
  recalculateInvoicesForCardChargeChange: vi.fn().mockResolvedValue({ count: 0, invoiceIds: [] }),
}));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/invoice/recalculate.js", () => recalculateMock);

import { recalculateInvoicesForCardChargeChange } from "../../src/domain/invoice/recalculate.js";
import { transactionsRouter } from "../../src/http/routes/v1/transactions.routes.js";
import { TEST_CARD_ID } from "../helpers/http-test-helpers.js";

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
    expect(recalculateInvoicesForCardChargeChange).not.toHaveBeenCalled();
  });

  it("POST / recalculates the invoice when the expense is on a card", async () => {
    const purchaseDate = new Date(2026, 10, 16, 12, 0, 0, 0);
    prismaMock.movimentacao.create.mockResolvedValue({
      ...transactionRecord,
      cartaoId: TEST_CARD_ID,
      data: purchaseDate,
    });

    const response = await request(app).post("/api/v1/transactions").send({
      descricao: "Mercado",
      valor: 80,
      data: "2026-11-16",
      tipo: "SAIDA",
      categoriaId: TEST_CATEGORY_ID,
      cartaoId: TEST_CARD_ID,
    });

    expect(response.status).toBe(201);
    expect(recalculateInvoicesForCardChargeChange).toHaveBeenCalledWith(
      TEST_USER.id,
      [TEST_CARD_ID],
      [purchaseDate]
    );
  });

  it("GET / filters transactions by calendar month", async () => {
    prismaMock.movimentacao.findMany.mockResolvedValue([]);

    const response = await request(app).get("/api/v1/transactions?month=2026-11");

    expect(response.status).toBe(200);
    expect(prismaMock.movimentacao.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          data: {
            gte: new Date(2026, 10, 1, 0, 0, 0, 0),
            lt: new Date(2026, 11, 1, 0, 0, 0, 0),
          },
        }),
      })
    );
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
    expect(recalculateInvoicesForCardChargeChange).toHaveBeenCalled();
  });

  it("PUT / recalculates the previous and the next card", async () => {
    const previousDate = new Date(2026, 9, 10, 12, 0, 0, 0);
    const nextDate = new Date(2026, 10, 20, 12, 0, 0, 0);
    const nextCardId = "33333333-3333-4333-8333-333333333333";
    prismaMock.movimentacao.findFirst.mockResolvedValue({
      cartaoId: TEST_CARD_ID,
      data: previousDate,
    });
    prismaMock.movimentacao.update.mockResolvedValue({
      ...transactionRecord,
      cartaoId: nextCardId,
      data: nextDate,
    });

    const response = await request(app).put(`/api/v1/transactions/${TEST_TRANSACTION_ID}`).send({
      descricao: "Mercado",
      valor: 300,
      data: "2026-11-20",
      tipo: "SAIDA",
      categoriaId: TEST_CATEGORY_ID,
      cartaoId: nextCardId,
    });

    expect(response.status).toBe(200);
    expect(recalculateInvoicesForCardChargeChange).toHaveBeenCalledWith(
      TEST_USER.id,
      [TEST_CARD_ID, nextCardId],
      [previousDate, nextDate]
    );
  });

  it("DELETE /:id removes transaction", async () => {
    prismaMock.movimentacao.delete.mockResolvedValue(transactionRecord);

    const response = await request(app).delete(`/api/v1/transactions/${TEST_TRANSACTION_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
