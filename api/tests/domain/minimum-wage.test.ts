import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearMinimumWageCache,
  FALLBACK_MINIMUM_WAGE,
  fetchMinimumWage,
} from "../../src/domain/retirement/minimum-wage.js";

afterEach(() => {
  clearMinimumWageCache();
});

describe("fetchMinimumWage", () => {
  it("reads the latest BCB SGS 1619 observation", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ data: "01/01/2026", valor: "1621.00" }],
    });

    const quote = await fetchMinimumWage(new Date("2026-09-01T12:00:00.000Z"), fetchImpl as unknown as typeof fetch);

    expect(quote.valor).toBe(1621);
    expect(quote.vigencia).toBe("01/01/2026");
    expect(quote.fallback).toBe(false);
    expect(quote.fonte).toContain("SGS 1619");
  });

  it("falls back to the 2026 statutory value when BCB is unavailable", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("network"));
    const quote = await fetchMinimumWage(new Date("2026-09-01T12:00:00.000Z"), fetchImpl as unknown as typeof fetch);

    expect(quote.valor).toBe(FALLBACK_MINIMUM_WAGE);
    expect(quote.fallback).toBe(true);
  });
});
