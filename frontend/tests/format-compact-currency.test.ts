import { describe, expect, it } from "vitest";
import { formatCompactCurrency } from "@/lib/format";
import { applyHideValues } from "@/lib/hide-values";

describe("formatCompactCurrency", () => {
  it("uses mil and M suffixes for timeline amounts", () => {
    applyHideValues(false);
    expect(formatCompactCurrency(100_000)).toBe("R$ 100 mil");
    expect(formatCompactCurrency(1_850_000)).toBe("R$ 1,85M");
    expect(formatCompactCurrency(450)).toMatch(/R\$\s?450/);
  });
});
