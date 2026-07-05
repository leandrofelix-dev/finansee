import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRouterTestApp,
  TEST_CARD_ID,
  TEST_CATEGORY_ID,
  TEST_INSTALLMENT_ID,
  TEST_USER,
} from "../helpers/http-test-helpers.js";

const prismaMock = vi.hoisted(() => ({
  compraParcelada: {
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findFirst: vi.fn(),
    findFirstOrThrow: vi.fn(),
    delete: vi.fn(),
  },
  faturaCartao: {
    findMany: vi.fn(),
  },
  pagamentoParcela: {
    upsert: vi.fn(),
  },
  categoria: {
    findFirst: vi.fn(),
  },
  cartao: {
    findFirst: vi.fn(),
  },
}));

const syncParcelasForInstallment = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const syncCompraParceladaTransaction = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const recalculateInvoicesForInstallmentChange = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ count: 0, invoiceIds: [] })
);

vi.mock("../../src/infrastructure/auth/session.js", () => ({
  getSessionUser: vi.fn().mockResolvedValue(TEST_USER),
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/installment/sync-parcelas.js", () => ({
  syncParcelasForInstallment,
}));

vi.mock("../../src/domain/installment/sync-transactions.js", () => ({
  syncCompraParceladaTransaction,
}));

vi.mock("../../src/domain/invoice/recalculate.js", () => ({
  recalculateInvoicesForInstallmentChange,
}));

import { installmentsRouter } from "../../src/http/routes/v1/installments.routes.js";

const app = createRouterTestApp(installmentsRouter, "/api/v1/installments");

const installmentRecord = {
  id: TEST_INSTALLMENT_ID,
  usuarioId: TEST_USER.id,
  descricao: "Curso",
  valorTotal: 1200,
  valorParcela: 200,
  quantidadeParcelas: 6,
  parcelaInicial: 1,
  dataInicio: new Date("2026-03-10"),
  formaPagamento: "DINHEIRO" as const,
  descricaoFormaPagamento: "PIX",
  cartaoId: null,
  categoriaId: TEST_CATEGORY_ID,
  cartao: null,
  categoria: { id: TEST_CATEGORY_ID, nome: "Educação" },
  pagamentos: [],
  parcelas: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.faturaCartao.findMany.mockResolvedValue([]);
  prismaMock.categoria.findFirst.mockResolvedValue({ id: TEST_CATEGORY_ID, nome: "Educação" });
});

describe("installments routes", () => {
  it("GET / returns installments with parcel breakdown", async () => {
    prismaMock.compraParcelada.findMany.mockResolvedValue([installmentRecord]);

    const response = await request(app).get("/api/v1/installments");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].descricao).toBe("Curso");
    expect(response.body.data[0].parcelas).toHaveLength(6);
  });

  it("POST / creates cash installment", async () => {
    prismaMock.compraParcelada.create.mockResolvedValue(installmentRecord);
    prismaMock.compraParcelada.findFirstOrThrow.mockResolvedValue(installmentRecord);

    const response = await request(app).post("/api/v1/installments").send({
      descricao: "Curso",
      valorTotal: 1200,
      quantidadeParcelas: 6,
      parcelaInicial: 1,
      dataInicio: "2026-03-10",
      formaPagamento: "DINHEIRO",
      descricaoFormaPagamento: "PIX",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.descricao).toBe("Curso");
    expect(syncCompraParceladaTransaction).toHaveBeenCalled();
  });

  it("POST / rejects card installment without cartaoId", async () => {
    const response = await request(app).post("/api/v1/installments").send({
      descricao: "Notebook",
      valorTotal: 3000,
      quantidadeParcelas: 10,
      parcelaInicial: 1,
      dataInicio: "2026-01-28",
      formaPagamento: "CARTAO",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(400);
  });

  it("PUT /:id updates cash installment", async () => {
    prismaMock.compraParcelada.findFirst.mockResolvedValue(installmentRecord);
    prismaMock.compraParcelada.update.mockResolvedValue({
      ...installmentRecord,
      descricao: "Curso avançado",
    });
    prismaMock.compraParcelada.findFirstOrThrow.mockResolvedValue({
      ...installmentRecord,
      descricao: "Curso avançado",
    });

    const response = await request(app).put(`/api/v1/installments/${TEST_INSTALLMENT_ID}`).send({
      descricao: "Curso avançado",
      valorTotal: 1200,
      quantidadeParcelas: 6,
      parcelaInicial: 1,
      dataInicio: "2026-03-10",
      formaPagamento: "DINHEIRO",
      descricaoFormaPagamento: "PIX",
      categoriaId: TEST_CATEGORY_ID,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.descricao).toBe("Curso avançado");
    expect(syncParcelasForInstallment).toHaveBeenCalled();
    expect(recalculateInvoicesForInstallmentChange).toHaveBeenCalled();
  });

  it("PUT /:id/payments marks cash installment parcel as paid", async () => {
    prismaMock.compraParcelada.findFirst.mockResolvedValue(installmentRecord);
    prismaMock.pagamentoParcela.upsert.mockResolvedValue({
      id: "pay-1",
      compraParceladaId: TEST_INSTALLMENT_ID,
      numeroParcela: 2,
      pago: true,
      pagoEm: new Date("2026-04-10"),
    });
    prismaMock.compraParcelada.findFirstOrThrow.mockResolvedValue({
      ...installmentRecord,
      pagamentos: [{ numeroParcela: 2, pago: true }],
    });

    const response = await request(app)
      .put(`/api/v1/installments/${TEST_INSTALLMENT_ID}/payments`)
      .send({ numeroParcela: 2, pago: true });

    expect(response.status).toBe(200);
    expect(prismaMock.pagamentoParcela.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          compraParceladaId: TEST_INSTALLMENT_ID,
          numeroParcela: 2,
          pago: true,
        }),
      })
    );
    expect(syncParcelasForInstallment).toHaveBeenCalled();
  });

  it("PUT /:id/payments rejects card installments", async () => {
    prismaMock.compraParcelada.findFirst.mockResolvedValue({
      ...installmentRecord,
      formaPagamento: "CARTAO",
      cartaoId: TEST_CARD_ID,
    });

    const response = await request(app)
      .put(`/api/v1/installments/${TEST_INSTALLMENT_ID}/payments`)
      .send({ numeroParcela: 1, pago: true });

    expect(response.status).toBe(400);
    expect(response.body.title).toBe("Only cash installments support manual parcel payments");
  });

  it("DELETE /:id removes installment", async () => {
    prismaMock.compraParcelada.findFirst.mockResolvedValue(installmentRecord);
    prismaMock.compraParcelada.delete.mockResolvedValue(installmentRecord);

    const response = await request(app).delete(`/api/v1/installments/${TEST_INSTALLMENT_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.data.success).toBe(true);
    expect(recalculateInvoicesForInstallmentChange).toHaveBeenCalled();
  });
});
