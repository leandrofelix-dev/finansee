import { describe, expect, it } from "vitest";

import {
  buildExpenseCategorySlices,
  filterExpenseReceipts,
} from "@/lib/expense-category-slices";
import type { PeriodOutflowReceipt } from "@/lib/period-outflows";

function receipt(partial: Partial<PeriodOutflowReceipt> & Pick<PeriodOutflowReceipt, "kind" | "amount" | "description">): PeriodOutflowReceipt {
  return {
    date: new Date(2026, 7, 10),
    paid: false,
    resourceId: partial.resourceId ?? partial.description,
    href: "/",
    ...partial,
  };
}

describe("buildExpenseCategorySlices", () => {
  const receipts = [
    receipt({
      kind: "fixo",
      description: "Aluguel",
      amount: 1500,
      categoriaId: "cat-moradia",
      categoriaNome: "Moradia",
      categoriaCor: "#111",
    }),
    receipt({
      kind: "avulso",
      description: "Mercado",
      amount: 200,
      categoriaId: "cat-food",
      categoriaNome: "Alimentação",
      categoriaCor: "#222",
    }),
    receipt({
      kind: "avulso",
      description: "Padaria",
      amount: 50,
      categoriaId: "cat-food",
      categoriaNome: "Alimentação",
      categoriaCor: "#222",
    }),
    receipt({
      kind: "fatura",
      description: "Nubank",
      amount: 800,
      categoriaNome: "Faturas",
      categoriaCor: "#820ad1",
    }),
    receipt({
      kind: "parcela",
      description: "Curso",
      amount: 100,
      categoriaId: "cat-edu",
      categoriaNome: "Educação",
      categoriaCor: "#333",
    }),
  ];

  it("groups receipts by category and sorts by amount", () => {
    expect(buildExpenseCategorySlices(receipts)).toEqual([
      { id: "cat-moradia", nome: "Moradia", cor: "#111", gasto: 1500 },
      { id: "__faturas__", nome: "Faturas", cor: "#820ad1", gasto: 800 },
      { id: "cat-food", nome: "Alimentação", cor: "#222", gasto: 250 },
      { id: "cat-edu", nome: "Educação", cor: "#333", gasto: 100 },
    ]);
  });

  it("filters by outflow kind", () => {
    expect(buildExpenseCategorySlices(receipts, { kind: "avulso" })).toEqual([
      { id: "cat-food", nome: "Alimentação", cor: "#222", gasto: 250 },
    ]);
  });

  it("filters by category ids and ignores uncategorized/fatura slices", () => {
    expect(
      buildExpenseCategorySlices(receipts, {
        categoryIds: "cat-food,cat-edu",
      })
    ).toEqual([
      { id: "cat-food", nome: "Alimentação", cor: "#222", gasto: 250 },
      { id: "cat-edu", nome: "Educação", cor: "#333", gasto: 100 },
    ]);
  });

  it("combines kind and category filters", () => {
    const filtered = filterExpenseReceipts(receipts, {
      kind: "avulso",
      categoryIds: "cat-food",
    });
    expect(filtered).toHaveLength(2);
    expect(buildExpenseCategorySlices(receipts, { kind: "avulso", categoryIds: "cat-food" })).toEqual([
      { id: "cat-food", nome: "Alimentação", cor: "#222", gasto: 250 },
    ]);
  });
});
