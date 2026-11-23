import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  cartao: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
  },
  compraParcelada: {
    findMany: vi.fn(),
  },
  movimentacao: {
    findMany: vi.fn(),
  },
  faturaCartao: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("../../src/infrastructure/prisma/client.js", () => ({
  prisma: prismaMock,
}));

import {
  recalculateInvoicesExpected,
  recalculateInvoicesForInstallmentChange,
  recalculateInvoicesForMonths,
} from "../../src/domain/invoice/recalculate.js";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CARD_ID = "22222222-2222-4222-8222-222222222222";

const card = {
  id: CARD_ID,
  usuarioId: USER_ID,
  nome: "Nubank",
  limite: 5000,
  diaFechamento: 5,
  diaVencimento: 12,
  cor: "#820AD1",
};

const cardInstallment = {
  id: "inst-1",
  usuarioId: USER_ID,
  cartaoId: CARD_ID,
  formaPagamento: "CARTAO" as const,
  dataInicio: new Date(2026, 0, 28),
  parcelaInicial: 1,
  quantidadeParcelas: 3,
  valorParcela: 500,
  valorTotal: 1500,
  descricao: "Notebook",
  categoriaId: "cat-1",
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.cartao.findMany.mockResolvedValue([card]);
  prismaMock.compraParcelada.findMany.mockResolvedValue([cardInstallment]);
  prismaMock.movimentacao.findMany.mockResolvedValue([]);
});

describe("recalculateInvoicesForMonths", () => {
  it("creates automatic invoice with expected and real amounts", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue(null);
    prismaMock.faturaCartao.upsert.mockResolvedValue({
      id: "inv-auto",
      cartaoId: CARD_ID,
      mes: 2,
      ano: 2026,
      valorEsperado: 500,
      valorReal: 500,
      valorRealManual: false,
    });

    const result = await recalculateInvoicesForMonths({
      usuarioId: USER_ID,
      cartaoId: CARD_ID,
      diaFechamento: 5,
      periods: [{ mes: 2, ano: 2026 }],
    });

    expect(result.invoiceIdsByPeriod.get("2026-2")).toBe("inv-auto");
    expect(prismaMock.faturaCartao.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          valorEsperado: 500,
          valorReal: 500,
          valorRealManual: false,
        }),
      })
    );
  });

  it("preserves manual valorReal and only updates valorEsperado", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue({
      id: "inv-manual",
      cartaoId: CARD_ID,
      mes: 2,
      ano: 2026,
      valorReal: 900,
      valorEsperado: 400,
      valorRealManual: true,
    });
    prismaMock.faturaCartao.update.mockResolvedValue({
      id: "inv-manual",
      valorEsperado: 500,
      valorReal: 900,
      valorRealManual: true,
    });

    const result = await recalculateInvoicesForMonths({
      usuarioId: USER_ID,
      cartaoId: CARD_ID,
      diaFechamento: 5,
      periods: [{ mes: 2, ano: 2026 }],
    });

    expect(result.invoiceIdsByPeriod.get("2026-2")).toBe("inv-manual");
    expect(prismaMock.faturaCartao.upsert).not.toHaveBeenCalled();
    expect(prismaMock.faturaCartao.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "inv-manual" },
        data: expect.objectContaining({
          valorEsperado: 500,
        }),
      })
    );
  });

  it("skips manual invoice update when expected amount is unchanged", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue({
      id: "inv-manual",
      cartaoId: CARD_ID,
      mes: 2,
      ano: 2026,
      valorReal: 900,
      valorEsperado: 500,
      valorRealManual: true,
    });

    await recalculateInvoicesForMonths({
      usuarioId: USER_ID,
      cartaoId: CARD_ID,
      diaFechamento: 5,
      periods: [{ mes: 2, ano: 2026 }],
    });

    expect(prismaMock.faturaCartao.update).not.toHaveBeenCalled();
    expect(prismaMock.faturaCartao.upsert).not.toHaveBeenCalled();
  });
});

describe("recalculateInvoicesExpected", () => {
  it("upserts invoices for each card and period", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue(null);
    prismaMock.faturaCartao.upsert.mockResolvedValue({ id: "inv-1" });

    const result = await recalculateInvoicesExpected({
      usuarioId: USER_ID,
      from: new Date(2026, 1, 1),
      to: new Date(2026, 1, 1),
      cartaoId: CARD_ID,
    });

    expect(result.count).toBeGreaterThan(0);
    expect(prismaMock.faturaCartao.upsert).toHaveBeenCalled();
  });

  it("updates manual invoice expected amount without overwriting valorReal", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue({
      id: "inv-manual",
      cartaoId: CARD_ID,
      mes: 2,
      ano: 2026,
      valorReal: 1200,
      valorEsperado: 400,
      valorRealManual: true,
    });
    prismaMock.faturaCartao.update.mockResolvedValue({ id: "inv-manual" });

    const result = await recalculateInvoicesExpected({
      usuarioId: USER_ID,
      from: new Date(2026, 1, 1),
      to: new Date(2026, 1, 1),
      cartaoId: CARD_ID,
    });

    expect(result.count).toBe(1);
    expect(prismaMock.faturaCartao.upsert).not.toHaveBeenCalled();
    expect(prismaMock.faturaCartao.update).toHaveBeenCalled();
  });
});

describe("recalculateInvoicesForInstallmentChange", () => {
  it("returns empty result when no card is involved", async () => {
    const result = await recalculateInvoicesForInstallmentChange(USER_ID, null, null);
    expect(result).toEqual({ count: 0, invoiceIds: [] });
    expect(prismaMock.cartao.findMany).not.toHaveBeenCalled();
  });

  it("recalculates previous and current card after installment change", async () => {
    prismaMock.faturaCartao.findUnique.mockResolvedValue(null);
    prismaMock.faturaCartao.upsert.mockResolvedValue({ id: "inv-1" });

    const previousCardId = "33333333-3333-4333-8333-333333333333";
    prismaMock.cartao.findMany
      .mockResolvedValueOnce([{ ...card, id: CARD_ID }])
      .mockResolvedValueOnce([{ ...card, id: previousCardId }]);

    await recalculateInvoicesForInstallmentChange(USER_ID, CARD_ID, previousCardId);

    expect(prismaMock.cartao.findMany).toHaveBeenCalled();
    expect(prismaMock.faturaCartao.upsert).toHaveBeenCalled();
  });
});
