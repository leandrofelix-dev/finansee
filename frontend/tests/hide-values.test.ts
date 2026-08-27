import { describe, expect, it } from "vitest";

import { HIDDEN_CURRENCY_MASK, applyHideValues, areValuesHidden } from "@/lib/hide-values";
import { formatCurrency, formatCurrencyTick } from "@/lib/format";

describe("hide-values", () => {
  it("masks currency when values are hidden", () => {
    applyHideValues(false);
    expect(formatCurrency(10).startsWith("R$")).toBe(true);

    applyHideValues(true);
    expect(areValuesHidden()).toBe(true);
    expect(formatCurrency(1234.56)).toBe(HIDDEN_CURRENCY_MASK);
    expect(formatCurrencyTick(1234.56)).toBe("");

    applyHideValues(false);
    expect(areValuesHidden()).toBe(false);
    expect(formatCurrencyTick(10).length).toBeGreaterThan(0);
  });
});
