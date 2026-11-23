import { describe, expect, it } from "vitest";
import {
  emptyResourceFilters,
  filtersAreActive,
  filtersAreEqual,
  filtersToQuery,
  joinCategoryIds,
  parseCategoryIds,
} from "@/lib/collection-filters";

describe("collection-filters", () => {
  it("builds query params from filters", () => {
    expect(
      filtersToQuery("invoices", {
        ...emptyResourceFilters,
        q: " nubank ",
        status: "ABERTA",
      })
    ).toEqual({ q: "nubank", status: "ABERTA" });

    expect(filtersToQuery("transactions", emptyResourceFilters)).toEqual({
      miscOnly: "true",
    });
    expect(filtersToQuery("transactions", { ...emptyResourceFilters, month: "2026-11" })).toEqual({
      miscOnly: "true",
      month: "2026-11",
    });
  });

  it("parses and joins category ids", () => {
    expect(parseCategoryIds("a, b ,c")).toEqual(["a", "b", "c"]);
    expect(joinCategoryIds(["a", "b"])).toBe("a,b");
  });

  it("detects active and equal filters", () => {
    const active = { ...emptyResourceFilters, q: "mercado" };
    expect(filtersAreActive(active)).toBe(true);
    expect(filtersAreActive(emptyResourceFilters)).toBe(false);
    expect(filtersAreEqual(active, { ...active })).toBe(true);
    expect(filtersAreEqual(active, emptyResourceFilters)).toBe(false);
  });
});
