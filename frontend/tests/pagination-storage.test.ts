import { afterEach, describe, expect, it } from "vitest";

import { readStoredPageSize, writeStoredPageSize } from "@/lib/pagination";

describe("pagination storage", () => {
  afterEach(() => {
    window.localStorage.removeItem("financee-page-size");
    window.localStorage.removeItem("fynix-page-size");
  });

  it("stores page size per screen", () => {
    writeStoredPageSize("installments", 25);
    writeStoredPageSize("incomes", 10);

    expect(readStoredPageSize("installments")).toBe(25);
    expect(readStoredPageSize("incomes")).toBe(10);
    expect(readStoredPageSize("cards")).toBe(10);
  });

  it("ignores invalid stored values", () => {
    window.localStorage.setItem("financee-page-size", JSON.stringify({ installments: 999 }));

    expect(readStoredPageSize("installments", 25)).toBe(25);
  });

  it("reads legacy fynix storage key", () => {
    window.localStorage.setItem("fynix-page-size", JSON.stringify({ installments: 50 }));

    expect(readStoredPageSize("installments")).toBe(50);
  });
});
