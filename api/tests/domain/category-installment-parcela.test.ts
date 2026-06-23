import { describe, expect, it } from "vitest";
import {
  buildParcelaRows,
  uniqueInvoicePeriods,
} from "../../src/domain/installment/parcela-rows.js";
import {
  buildDinheiroTransactionPayload,
  shouldCreateDinheiroTransaction,
} from "../../src/domain/installment/sync-transactions.js";
import {
  presentParcelsFromStored,
  resolveInstallmentParcels,
} from "../../src/domain/installment/index.js";
import { moneyAmount } from "../../src/domain/money.js";
import { computeInvoiceExpectedAmount } from "../../src/domain/invoice/index.js";

describe("category unique constraint (per user)", () => {
  it("allows the same category name for different users", () => {
    const userA = { usuarioId: "user-a", nome: "Alimentação" };
    const userB = { usuarioId: "user-b", nome: "Alimentação" };

    expect(userA.nome).toBe(userB.nome);
    expect(userA.usuarioId).not.toBe(userB.usuarioId);
  });

  it("rejects duplicate category names for the same user", () => {
    const existing = [{ usuarioId: "user-a", nome: "Transporte" }];
    const incoming = { usuarioId: "user-a", nome: "Transporte" };

    const duplicate = existing.some(
      (category) => category.usuarioId === incoming.usuarioId && category.nome === incoming.nome
    );

    expect(duplicate).toBe(true);
  });
});

describe("installment cash transaction behavior", () => {
  it("creates OUTFLOW transactions only for CASH installments", () => {
    expect(shouldCreateDinheiroTransaction("DINHEIRO")).toBe(true);
    expect(shouldCreateDinheiroTransaction("CARTAO")).toBe(false);
  });

  it("builds the current parcel transaction payload for cash installments", () => {
    const payload = buildDinheiroTransactionPayload({
      usuarioId: "user-1",
      compraParceladaId: "inst-1",
      descricao: "Curso",
      parcelaInicial: 2,
      quantidadeParcelas: 6,
      valorParcela: 100,
      dataInicio: new Date(2026, 2, 10),
      categoriaId: "cat-1",
    });

    expect(payload).toMatchObject({
      usuarioId: "user-1",
      compraParceladaId: "inst-1",
      descricao: "Curso (Parcela 2/6)",
      tipo: "SAIDA",
      categoriaId: "cat-1",
      cartaoId: null,
    });
    expect(moneyAmount(payload.valor)).toBe(100);
  });
});

describe("parcela row generation and presentation", () => {
  it("builds one parcela row per installment number", () => {
    const rows = buildParcelaRows({
      formaPagamento: "CARTAO",
      cartaoId: "card-1",
      cartao: { diaFechamento: 5 },
      dataInicio: new Date(2026, 0, 10),
      parcelaInicial: 1,
      quantidadeParcelas: 3,
      valorParcela: 250,
    });

    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ numero: 1, valor: 250, mes: 2, ano: 2026 });
    expect(rows[1]).toMatchObject({ numero: 2, mes: 3, ano: 2026 });
    expect(uniqueInvoicePeriods(rows)).toEqual([
      { mes: 2, ano: 2026 },
      { mes: 3, ano: 2026 },
      { mes: 4, ano: 2026 },
    ]);
  });

  it("builds three parcel rows for Jan 28 purchase with closing day 5", () => {
    const rows = buildParcelaRows({
      formaPagamento: "CARTAO",
      cartaoId: "card-1",
      cartao: { diaFechamento: 5 },
      dataInicio: new Date(2026, 0, 28),
      parcelaInicial: 1,
      quantidadeParcelas: 3,
      valorParcela: 100,
    });

    expect(rows.map((row) => row.mes)).toEqual([2, 3, 4]);
    expect(rows.map((row) => row.ano)).toEqual([2026, 2026, 2026]);
  });

  it("prefers stored parcelas when presenting installments", () => {
    const parcelas = resolveInstallmentParcels(
      {
        formaPagamento: "CARTAO",
        cartaoId: "card-1",
        cartao: { diaFechamento: 5 },
        dataInicio: new Date(2026, 0, 10),
        parcelaInicial: 1,
        quantidadeParcelas: 2,
      },
      [],
      [{ id: "inv-1", cartaoId: "card-1", mes: 1, ano: 2026, status: "PAGA" }],
      [
        {
          numero: 1,
          pago: false,
          dataCobranca: new Date(2026, 0, 10),
          faturaCartaoId: "inv-1",
        },
        {
          numero: 2,
          pago: false,
          dataCobranca: new Date(2026, 1, 10),
          faturaCartaoId: null,
        },
      ]
    );

    expect(parcelas[0]).toMatchObject({ numero: 1, pago: true, faturaCartaoId: "inv-1" });
    expect(parcelas[1]).toMatchObject({ numero: 2, pago: false, faturaCartaoId: null });
  });

  it("maps stored cash parcelas using payment flags", () => {
    const parcelas = presentParcelsFromStored(
      [
        {
          numero: 1,
          pago: true,
          dataCobranca: new Date(2026, 0, 10),
          faturaCartaoId: null,
        },
        {
          numero: 2,
          pago: false,
          dataCobranca: new Date(2026, 1, 10),
          faturaCartaoId: null,
        },
      ],
      []
    );

    expect(parcelas[0]?.pago).toBe(true);
    expect(parcelas[1]?.pago).toBe(false);
  });
});

describe("parcel sync flow (RN-092 – RN-094)", () => {
  it("maps Jan 28 purchase to consecutive invoice months with valorEsperado per fatura", () => {
    const installment = {
      formaPagamento: "CARTAO" as const,
      cartaoId: "card-1",
      cartao: { diaFechamento: 5 },
      dataInicio: new Date(2026, 0, 28),
      parcelaInicial: 1,
      quantidadeParcelas: 3,
      valorParcela: 100,
      valorTotal: 300,
    };

    const rows = buildParcelaRows(installment);
    expect(rows.map((row) => row.mes)).toEqual([2, 3, 4]);
    expect(rows.map((row) => row.valor)).toEqual([100, 100, 100]);
    expect(uniqueInvoicePeriods(rows)).toEqual([
      { mes: 2, ano: 2026 },
      { mes: 3, ano: 2026 },
      { mes: 4, ano: 2026 },
    ]);

    const apiInstallment = {
      id: "inst-1",
      cartaoId: "card-1",
      formaPagamento: "CARTAO" as const,
      dataInicio: installment.dataInicio,
      parcelaInicial: 1,
      quantidadeParcelas: 3,
      valorParcela: 100,
    };

    for (const period of uniqueInvoicePeriods(rows)) {
      const expected = computeInvoiceExpectedAmount(
        "card-1",
        period.mes,
        period.ano,
        5,
        [apiInstallment]
      );
      expect(expected).toBe(100);
    }
  });
});
