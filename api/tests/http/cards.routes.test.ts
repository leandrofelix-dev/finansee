import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CARD_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  cartao: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const syncParcelasForCard = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const recalculateInvoicesExpected = vi.hoisted(() => vi.fn().mockResolvedValue({ count: 0, invoiceIds: [] }));

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/installment/sync-parcelas.js", () => ({
  syncParcelasForCard,
}));

vi.mock("../../src/domain/invoice/recalculate.js", () => ({
  recalculateInvoicesExpected,
}));

import { cardsRouter } from "../../src/http/routes/v1/cards.routes.js";

const app = createRouterTestApp(cardsRouter, "/api/v1/cards");

const cardRecord = {
  id: TEST_CARD_ID,
  usuarioId: TEST_USER.id,
  nome: "Nubank",
  limite: 5000,
  diaFechamento: 5,
  diaVencimento: 12,
  cor: "#820AD1",
  faturas: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("cards routes", () => {
  it("GET / lists cards", async () => {
    prismaMock.cartao.findMany.mockResolvedValue([cardRecord]);

    const response = await request(app).get("/api/v1/cards");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].nome).toBe("Nubank");
  });

  it("POST / creates card", async () => {
    prismaMock.cartao.create.mockResolvedValue(cardRecord);

    const response = await request(app).post("/api/v1/cards").send({
      nome: "Nubank",
      limite: 5000,
      diaFechamento: 5,
      diaVencimento: 12,
      cor: "#820AD1",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.nome).toBe("Nubank");
  });

  it("PUT /:id recalculates invoices when closing day changes", async () => {
    prismaMock.cartao.findFirst.mockResolvedValue({ ...cardRecord, diaFechamento: 10 });
    prismaMock.cartao.update.mockResolvedValue({ ...cardRecord, diaFechamento: 5 });

    const response = await request(app).put(`/api/v1/cards/${TEST_CARD_ID}`).send({
      nome: "Nubank",
      limite: 5000,
      diaFechamento: 5,
      diaVencimento: 12,
      cor: "#820AD1",
    });

    expect(response.status).toBe(200);
    expect(syncParcelasForCard).toHaveBeenCalledWith(TEST_USER.id, TEST_CARD_ID);
    expect(recalculateInvoicesExpected).toHaveBeenCalledWith({
      usuarioId: TEST_USER.id,
      cartaoId: TEST_CARD_ID,
    });
  });

  it("DELETE /:id removes card", async () => {
    prismaMock.cartao.delete.mockResolvedValue(cardRecord);

    const response = await request(app).delete(`/api/v1/cards/${TEST_CARD_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
  });
});
