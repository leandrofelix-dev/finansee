import { beforeEach, describe, expect, it, vi } from "vitest";
import { syncParcelasForInstallment } from "../../src/domain/installment/sync-parcelas.js";

const prismaMock = vi.hoisted(() => ({
  cartao: {
    findUnique: vi.fn(),
  },
  parcela: {
    upsert: vi.fn(),
    deleteMany: vi.fn(),
    updateMany: vi.fn(),
  },
  faturaCartao: {
    findMany: vi.fn().mockResolvedValue([]),
  },
}));

const recalculateInvoicesForMonths = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    invoiceIdsByPeriod: new Map([["2026-6", "invoice-1"]]),
  })
);

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/domain/invoice/recalculate.js", () => ({
  recalculateInvoicesForMonths,
}));

describe("syncParcelasForInstallment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.parcela.upsert.mockResolvedValue({});
    prismaMock.parcela.deleteMany.mockResolvedValue({ count: 0 });
    prismaMock.parcela.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.cartao.findUnique.mockResolvedValue({
      id: "card-1",
      diaFechamento: 5,
    });
  });

  it("upserts cash installment parcel rows", async () => {
    await syncParcelasForInstallment({
      id: "inst-1",
      usuarioId: "user-1",
      descricao: "Curso",
      valorTotal: 600,
      valorParcela: 200,
      quantidadeParcelas: 3,
      parcelaInicial: 1,
      dataInicio: new Date("2026-03-10"),
      formaPagamento: "DINHEIRO",
      cartaoId: null,
      pagamentos: [{ numeroParcela: 1, pago: true, pagoEm: new Date("2026-03-10") }],
      parcelas: [],
    });

    expect(prismaMock.parcela.upsert).toHaveBeenCalledTimes(3);
    expect(recalculateInvoicesForMonths).not.toHaveBeenCalled();
  });

  it("links card installments to invoice periods", async () => {
    await syncParcelasForInstallment({
      id: "inst-2",
      usuarioId: "user-1",
      descricao: "Notebook",
      valorTotal: 3000,
      valorParcela: 300,
      quantidadeParcelas: 10,
      parcelaInicial: 1,
      dataInicio: new Date("2026-01-28"),
      formaPagamento: "CARTAO",
      cartaoId: "card-1",
      cartao: { id: "card-1", diaFechamento: 5 },
      pagamentos: [],
      parcelas: [],
    });

    expect(recalculateInvoicesForMonths).toHaveBeenCalled();
    expect(prismaMock.parcela.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          faturaCartaoId: "invoice-1",
        }),
      })
    );
  });

  it("throws when card installment has no card", async () => {
    prismaMock.cartao.findUnique.mockResolvedValue(null);

    await expect(
      syncParcelasForInstallment({
        id: "inst-3",
        usuarioId: "user-1",
        descricao: "Notebook",
        valorTotal: 3000,
        valorParcela: 300,
        quantidadeParcelas: 10,
        parcelaInicial: 1,
        dataInicio: new Date("2026-01-28"),
        formaPagamento: "CARTAO",
        cartaoId: "missing-card",
        pagamentos: [],
        parcelas: [],
      })
    ).rejects.toThrow("Card not found for installment");
  });
});
