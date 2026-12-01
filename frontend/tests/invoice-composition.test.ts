import { describe, expect, it } from "vitest";

import { buildInvoiceComposition } from "@/lib/invoice-composition";
import type { CompraParcelada, Fatura, Movimentacao } from "@/types/domain";

const invoice = {
  id: "invoice-1",
  cartaoId: "card-1",
  mes: 12,
  ano: 2026,
  valorReal: 180,
  valorEsperado: 180,
  valorRealManual: false,
  status: "ABERTA",
  cartao: {
    id: "card-1",
    nome: "Nubank",
    limite: 5000,
    diaFechamento: 9,
    diaVencimento: 16,
    cor: "#820AD1",
  },
} as Fatura;

describe("buildInvoiceComposition", () => {
  it("splits cash purchases and installments that belong to the invoice", () => {
    const transactions = [
      {
        id: "late",
        descricao: "Mercado",
        valor: 80,
        tipo: "SAIDA",
        data: "2026-11-16",
        cartaoId: "card-1",
        compraParceladaId: null,
      },
      {
        id: "early",
        descricao: "Farmácia",
        valor: 40,
        tipo: "SAIDA",
        data: "2026-11-08",
        cartaoId: "card-1",
      },
    ] as Movimentacao[];
    const installments = [
      {
        id: "inst-1",
        descricao: "Notebook",
        valorTotal: 300,
        quantidadeParcelas: 3,
        parcelaInicial: 1,
        valorParcela: 100,
        dataInicio: "2026-10-02",
        formaPagamento: "CARTAO",
        cartaoId: "card-1",
        categoriaId: "cat-1",
        categoria: { id: "cat-1", nome: "Casa", cor: "#111", icone: "home" },
        parcelas: [
          { numero: 1, pago: false, mes: 11, ano: 2026, faturaCartaoId: "other" },
          { numero: 2, pago: false, mes: 12, ano: 2026, faturaCartaoId: "invoice-1" },
        ],
      },
    ] as CompraParcelada[];

    const composition = buildInvoiceComposition(invoice, installments, transactions);

    expect(composition.cash).toBe(80);
    expect(composition.installments).toBe(100);
    expect(composition.total).toBe(180);
    expect(composition.items.map((item) => item.description)).toEqual(["Mercado", "Notebook"]);
    expect(composition.items[0]?.source).toEqual({ resource: "transactions", id: "late" });
    expect(composition.items[1]?.source).toEqual({ resource: "installments", id: "inst-1" });
    expect(composition.items[1]?.kindLabel).toBe("Parcela 2/3");
    expect(composition.cashPercent + composition.installmentPercent).toBe(100);
  });
});
