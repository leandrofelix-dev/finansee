import { describe, expect, it } from "vitest";
import {
  applyGlobalSearchQuery,
  buildGlobalSearchUrl,
  clearGlobalSearchParams,
  filterItemsByRecordId,
  readGlobalSearchParams,
} from "@/lib/global-search";

describe("global-search", () => {
  it("reads and builds search params", () => {
    const params = new URLSearchParams("gsq=mercado&gsid=tx-1&other=1");
    expect(readGlobalSearchParams(params)).toEqual({ query: "mercado", recordId: "tx-1" });
    expect(buildGlobalSearchUrl("/transactions", "Mercado", "tx-1")).toBe(
      "/transactions?gsq=Mercado&gsid=tx-1"
    );
    expect(buildGlobalSearchUrl("/invoices?invoiceId=inv-1&month=7&year=2026", "Nubank", "inv-1")).toBe(
      "/invoices?invoiceId=inv-1&month=7&year=2026&gsq=Nubank&gsid=inv-1"
    );
  });

  it("clears search params", () => {
    const next = clearGlobalSearchParams(new URLSearchParams("gsq=mercado&gsid=tx-1&page=2"));
    expect(next.get("gsq")).toBeNull();
    expect(next.get("gsid")).toBeNull();
    expect(next.get("page")).toBe("2");
  });

  it("applies trimmed query and clears record id", () => {
    const next = applyGlobalSearchQuery(new URLSearchParams("gsid=tx-1"), "  mercado ");
    expect(next.get("gsq")).toBe("mercado");
    expect(next.get("gsid")).toBeNull();

    const cleared = applyGlobalSearchQuery(new URLSearchParams("gsq=old"), "   ");
    expect(cleared.get("gsq")).toBeNull();
  });

  it("filters items by record id when enabled", () => {
    const items = [{ id: "a" }, { id: "b" }];
    expect(filterItemsByRecordId(items, "b", true)).toEqual([{ id: "b" }]);
    expect(filterItemsByRecordId(items, "b", false)).toEqual(items);
    expect(filterItemsByRecordId(items, null, true)).toEqual(items);
  });
});
