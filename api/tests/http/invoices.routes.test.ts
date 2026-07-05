import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CARD_ID,
  TEST_INVOICE_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  cartao: {
    findFirst: vi.fn(),
  },
  faturaCartao: {
    findMany: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const syncParcelasForCard = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const recalculateInvoicesExpected = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ count: 2, invoiceIds: ["inv-1", "inv-2"] })
);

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

import { invoicesRouter } from "../../src/http/routes/v1/invoices.routes.js";

const app = createRouterTestApp(invoicesRouter, "/api/v1/invoices");

const invoiceRecord = {
  id: TEST_INVOICE_ID,
  cartaoId: TEST_CARD_ID,
  usuarioId: TEST_USER.id,
  mes: 6,
  ano: 2026,
  valorReal: 1500,
  valorEsperado: 1400,
  valorRealManual: true,
  status: "ABERTA" as const,
  cartao: {
    id: TEST_CARD_ID,
    nome: "Nubank",
    limite: 5000,
    diaFechamento: 5,
    diaVencimento: 12,
    cor: "#820AD1",
    usuarioId: TEST_USER.id,
  },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("invoices routes", () => {
  it("GET / returns user invoices", async () => {
    prismaMock.faturaCartao.findMany.mockResolvedValue([invoiceRecord]);

    const response = await request(app).get("/api/v1/invoices");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].valorReal).toBe(1500);
    expect(prismaMock.faturaCartao.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ usuarioId: TEST_USER.id }),
      })
    );
  });

  it("POST / rejects missing required fields", async () => {
    const response = await request(app).post("/api/v1/invoices").send({ valorReal: 100 });

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Validation Error");
  });

  it("POST / creates or updates invoice for owned card", async () => {
    prismaMock.cartao.findFirst.mockResolvedValue({ id: TEST_CARD_ID });
    prismaMock.faturaCartao.upsert.mockResolvedValue(invoiceRecord);

    const response = await request(app).post("/api/v1/invoices").send({
      cartaoId: TEST_CARD_ID,
      mes: 6,
      ano: 2026,
      valorReal: 1650,
      valorRealManual: true,
      status: "ABERTA",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valorReal).toBe(1500);
    expect(prismaMock.faturaCartao.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          valorReal: 1650,
          valorRealManual: true,
        }),
      })
    );
    expect(syncParcelasForCard).toHaveBeenCalledWith(TEST_USER.id, TEST_CARD_ID);
  });

  it("POST / returns 404 when card does not belong to user", async () => {
    prismaMock.cartao.findFirst.mockResolvedValue(null);

    const response = await request(app).post("/api/v1/invoices").send({
      cartaoId: TEST_CARD_ID,
      mes: 6,
      ano: 2026,
      valorReal: 900,
      status: "ABERTA",
    });

    expect(response.status).toBe(404);
    expect(response.body.title).toBe("Card Not Found");
  });

  it("PUT /:id updates invoice with full payload", async () => {
    prismaMock.faturaCartao.update.mockResolvedValue({
      ...invoiceRecord,
      valorReal: 1650.75,
    });

    const response = await request(app).put(`/api/v1/invoices/${TEST_INVOICE_ID}`).send({
      cartaoId: TEST_CARD_ID,
      mes: 6,
      ano: 2026,
      valorReal: 1650.75,
      valorRealManual: true,
      status: "ABERTA",
    });

    expect(response.status).toBe(200);
    expect(response.body.data.valorReal).toBe(1650.75);
    expect(prismaMock.faturaCartao.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: TEST_INVOICE_ID, usuarioId: TEST_USER.id },
        data: expect.objectContaining({
          cartaoId: TEST_CARD_ID,
          mes: 6,
          ano: 2026,
          valorReal: 1650.75,
          valorRealManual: true,
          status: "ABERTA",
        }),
      })
    );
  });

  it("PUT /:id rejects missing identity fields", async () => {
    const response = await request(app).put(`/api/v1/invoices/${TEST_INVOICE_ID}`).send({
      valorReal: 1000,
      status: "ABERTA",
    });

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Validation Error");
  });

  it("POST /recalculate delegates to domain service", async () => {
    const response = await request(app).post("/api/v1/invoices/recalculate").query({ cardId: TEST_CARD_ID });

    expect(response.status).toBe(200);
    expect(response.body.data.count).toBe(2);
    expect(recalculateInvoicesExpected).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: TEST_USER.id,
        cartaoId: TEST_CARD_ID,
      })
    );
  });

  it("DELETE /:id removes invoice for user", async () => {
    prismaMock.faturaCartao.delete.mockResolvedValue(invoiceRecord);

    const response = await request(app).delete(`/api/v1/invoices/${TEST_INVOICE_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
    expect(prismaMock.faturaCartao.delete).toHaveBeenCalledWith({
      where: { id: TEST_INVOICE_ID, usuarioId: TEST_USER.id },
    });
  });

  it("returns 401 without authenticated user", async () => {
    const { getSessionUser } = await import("../../src/infrastructure/auth/session.js");
    vi.mocked(getSessionUser).mockResolvedValueOnce(null);

    const response = await request(app).get("/api/v1/invoices");

    expect(response.status).toBe(401);
    expect(response.body.title).toBe("Unauthorized");
  });
});
