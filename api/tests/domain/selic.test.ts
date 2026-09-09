import { afterEach, describe, expect, it, vi } from "vitest";
import { clearSelicCache, FALLBACK_SELIC_PERCENT, fetchSelic } from "../../src/domain/retirement/selic.js";

afterEach(() => {
  clearSelicCache();
});

describe("fetchSelic", () => {
  it("reads the latest BCB SGS 432 observation", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ data: "01/09/2026", valor: "14.75" }],
    });

    const quote = await fetchSelic(new Date("2026-09-01T12:00:00.000Z"), fetchImpl as unknown as typeof fetch);

    expect(quote.valor).toBe(14.75);
    expect(quote.vigencia).toBe("01/09/2026");
    expect(quote.fallback).toBe(false);
    expect(quote.fonte).toContain("SGS 432");
  });

  it("falls back when BCB is unavailable", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("network"));
    const quote = await fetchSelic(new Date("2026-09-01T12:00:00.000Z"), fetchImpl as unknown as typeof fetch);

    expect(quote.valor).toBe(FALLBACK_SELIC_PERCENT);
    expect(quote.fallback).toBe(true);
  });
});
