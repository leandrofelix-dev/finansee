import { describe, expect, it } from "vitest";
import {
  cardSortComparators,
  createCategorySortComparators,
  debtSortComparators,
  invoiceSortComparators,
} from "@/lib/crud-table-sort";

describe("crud-table-sort", () => {
  it("sorts invoices by month/year", () => {
    const earlier = {
      mes: 5,
      ano: 2026,
      cartao: { nome: "A" },
      status: "ABERTA",
      valorReal: 100,
    } as Parameters<typeof invoiceSortComparators.month>[0];
    const later = {
      mes: 6,
      ano: 2026,
      cartao: { nome: "B" },
      status: "ABERTA",
      valorReal: 200,
    } as Parameters<typeof invoiceSortComparators.month>[0];

    expect(invoiceSortComparators.month(earlier, later)).toBeLessThan(0);
    expect(invoiceSortComparators.card(earlier, later)).toBeLessThan(0);
  });

  it("sorts cards by closing and due day", () => {
    const left = {
      nome: "A",
      limite: 1000,
      diaFechamento: 5,
      diaVencimento: 12,
    } as Parameters<typeof cardSortComparators.closing>[0];
    const right = {
      nome: "B",
      limite: 2000,
      diaFechamento: 10,
      diaVencimento: 15,
    } as Parameters<typeof cardSortComparators.closing>[0];

    expect(cardSortComparators.closing(left, right)).toBeLessThan(0);
    expect(cardSortComparators.dueDay(left, right)).toBeLessThan(0);
  });

  it("sorts categories by allocation remaining", () => {
    const left = { id: "cat-1", nome: "A", limiteMaximo: 900 } as Parameters<
      ReturnType<typeof createCategorySortComparators>["remaining"]
    >[0];
    const right = { id: "cat-2", nome: "B", limiteMaximo: 500 } as Parameters<
      ReturnType<typeof createCategorySortComparators>["remaining"]
    >[0];
    const comparators = createCategorySortComparators([
      { id: "cat-1", restante: 500, limiteDiario: 20 } as never,
      { id: "cat-2", restante: 100, limiteDiario: 5 } as never,
    ]);

    expect(comparators.remaining(left, right)).toBeGreaterThan(0);
    expect(comparators.target(left, right)).toBeGreaterThan(0);
  });

  it("sorts debts by paid status", () => {
    const unpaid = {
      descricao: "A",
      categoria: { nome: "X" },
      data: "2026-06-01",
      pago: false,
    } as Parameters<typeof debtSortComparators.status>[0];
    const paid = {
      descricao: "B",
      categoria: { nome: "Y" },
      data: "2026-06-02",
      pago: true,
    } as Parameters<typeof debtSortComparators.status>[0];

    expect(debtSortComparators.status(unpaid, paid)).toBeLessThan(0);
  });
});
