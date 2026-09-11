import { describe, expect, it } from "vitest";

import {
  buildInvoiceEvolutionPoints,
  invoiceEffectiveAmount,
  invoiceExpectedAmount,
} from "@/lib/invoice-evolution";
import type { Fatura } from "@/types/domain";

function invoice(partial: Partial<Fatura> & Pick<Fatura, "id" | "cartaoId" | "mes" | "ano" | "valorReal">): Fatura {
  return {
    status: "ABERTA",
    valorEsperado: partial.valorEsperado ?? partial.valorReal,
    valorRealManual: false,
    cartao: {
      id: partial.cartaoId,
      nome: "Cartão",
      limite: 5000,
      diaFechamento: 10,
      diaVencimento: 17,
      cor: "#820ad1",
    },
    ...partial,
  };
}

describe("invoice-evolution", () => {
  it("uses manual real amount when valorRealManual is true", () => {
    const item = invoice({
      id: "1",
      cartaoId: "c1",
      mes: 8,
      ano: 2026,
      valorReal: 900,
      valorEsperado: 700,
      valorRealManual: true,
    });

    expect(invoiceEffectiveAmount(item)).toBe(900);
    expect(invoiceExpectedAmount(item)).toBe(700);
  });

  it("groups invoices by month and filters by card", () => {
    const invoices = [
      invoice({ id: "a", cartaoId: "nubank", mes: 7, ano: 2026, valorReal: 100, valorEsperado: 100 }),
      invoice({ id: "b", cartaoId: "nubank", mes: 8, ano: 2026, valorReal: 200, valorEsperado: 180, valorRealManual: true }),
      invoice({ id: "c", cartaoId: "itau", mes: 8, ano: 2026, valorReal: 50, valorEsperado: 50 }),
      invoice({ id: "d", cartaoId: "nubank", mes: 6, ano: 2026, valorReal: 80, valorEsperado: 80 }),
    ];

    expect(buildInvoiceEvolutionPoints(invoices)).toEqual([
      { key: "2026-06", mes: "06/2026", mesNumero: 6, ano: 2026, total: 80, esperado: 80, count: 1 },
      { key: "2026-07", mes: "07/2026", mesNumero: 7, ano: 2026, total: 100, esperado: 100, count: 1 },
      { key: "2026-08", mes: "08/2026", mesNumero: 8, ano: 2026, total: 250, esperado: 230, count: 2 },
    ]);

    expect(buildInvoiceEvolutionPoints(invoices, { cartaoId: "nubank" })).toEqual([
      { key: "2026-06", mes: "06/2026", mesNumero: 6, ano: 2026, total: 80, esperado: 80, count: 1 },
      { key: "2026-07", mes: "07/2026", mesNumero: 7, ano: 2026, total: 100, esperado: 100, count: 1 },
      { key: "2026-08", mes: "08/2026", mesNumero: 8, ano: 2026, total: 200, esperado: 180, count: 1 },
    ]);
  });

  it("starts from the first month with invoice value", () => {
    const invoices = [
      invoice({ id: "empty-1", cartaoId: "nubank", mes: 4, ano: 2026, valorReal: 0, valorEsperado: 0 }),
      invoice({ id: "empty-2", cartaoId: "nubank", mes: 5, ano: 2026, valorReal: 0, valorEsperado: 0 }),
      invoice({ id: "first", cartaoId: "nubank", mes: 6, ano: 2026, valorReal: 80, valorEsperado: 80 }),
      invoice({ id: "next", cartaoId: "nubank", mes: 7, ano: 2026, valorReal: 100, valorEsperado: 100 }),
    ];

    expect(buildInvoiceEvolutionPoints(invoices).map((point) => point.key)).toEqual([
      "2026-06",
      "2026-07",
    ]);
  });
});
