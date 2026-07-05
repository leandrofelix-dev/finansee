import { describe, expect, it } from "vitest";
import {
  categoryIdFilter,
  getQueryString,
  getQueryStringList,
  textContains,
} from "../../src/http/utils/collection-filters.js";

function mockRequest(query: Record<string, string | string[] | undefined>) {
  return { query } as Parameters<typeof getQueryString>[0];
}

describe("collection-filters", () => {
  it("getQueryString trims and returns undefined for empty values", () => {
    expect(getQueryString(mockRequest({ q: "  mercado  " }), "q")).toBe("mercado");
    expect(getQueryString(mockRequest({ q: "" }), "q")).toBeUndefined();
    expect(getQueryString(mockRequest({}), "q")).toBeUndefined();
  });

  it("getQueryStringList splits comma-separated ids", () => {
    expect(getQueryStringList(mockRequest({ categoryId: "a, b ,c" }), "categoryId")).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(getQueryStringList(mockRequest({ categoryId: " , " }), "categoryId")).toBeUndefined();
  });

  it("categoryIdFilter builds prisma in filter", () => {
    expect(categoryIdFilter(["cat-1", "cat-2"])).toEqual({
      categoriaId: { in: ["cat-1", "cat-2"] },
    });
    expect(categoryIdFilter([])).toEqual({});
    expect(categoryIdFilter(undefined)).toEqual({});
  });

  it("textContains is case insensitive", () => {
    expect(textContains("Mercado")).toEqual({
      contains: "Mercado",
      mode: "insensitive",
    });
  });
});
