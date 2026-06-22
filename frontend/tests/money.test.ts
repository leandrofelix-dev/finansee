import { describe, expect, it } from "vitest";
import { moneyAmount } from "@/lib/money";

describe("moneyAmount", () => {
  it("parses numeric strings from API decimals", () => {
    expect(moneyAmount("200200.5")).toBe(200200.5);
  });

  it("returns 0 for empty and invalid values", () => {
    expect(moneyAmount(null)).toBe(0);
    expect(moneyAmount(undefined)).toBe(0);
    expect(moneyAmount("")).toBe(0);
    expect(moneyAmount("abc")).toBe(0);
    expect(moneyAmount(NaN)).toBe(0);
  });
});
