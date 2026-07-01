import { describe, expect, it } from "vitest";

import type { InstallmentTimelineItem } from "@/lib/installment-timeline";
import { installmentMatchesTimelineFilters } from "@/lib/installment-timeline-filters";

const baseInstallment: InstallmentTimelineItem = {
  id: "1",
  descricao: "Notebook Dell",
  valorTotal: 3000,
  quantidadeParcelas: 10,
  parcelaInicial: 1,
  valorParcela: 300,
  dataInicio: "2026-01-15",
  formaPagamento: "CARTAO",
  categoriaId: "cat-tech",
  categoria: { id: "cat-tech", nome: "Tecnologia", cor: "#111" },
  cartaoId: "card-nu",
  cartao: { nome: "Nubank", cor: "#820ad1" },
  parcelas: [{ numero: 1, mes: 2, ano: 2026, pago: false }],
};

describe("installment-timeline-filters", () => {
  it("filters by category, card, method and search query", () => {
    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "",
        cardId: "",
        categoryIds: "",
        query: "",
      })
    ).toBe(true);

    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "CARTAO",
        cardId: "card-nu",
        categoryIds: "cat-tech",
        query: "notebook",
      })
    ).toBe(true);

    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "DINHEIRO",
        cardId: "",
        categoryIds: "",
        query: "",
      })
    ).toBe(false);

    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "",
        cardId: "card-itau",
        categoryIds: "",
        query: "",
      })
    ).toBe(false);

    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "",
        cardId: "",
        categoryIds: "cat-food",
        query: "",
      })
    ).toBe(false);

    expect(
      installmentMatchesTimelineFilters(baseInstallment, {
        showFinished: true,
        paymentMethod: "",
        cardId: "",
        categoryIds: "",
        query: "nubank",
      })
    ).toBe(true);
  });
});
