import { describe, expect, it } from "vitest";
import {
  centsFromAmount,
  centsFromDigitString,
  formatCentsCanonical,
  formatCentsDisplay,
  moneyAmount,
} from "@/lib/money";

describe("moneyAmount", () => {
  it("parses numeric strings from API decimals", () => {
    expect(moneyAmount("200200.5")).toBe(200200.5);
  });

  it("parses Brazilian formatted amounts", () => {
    expect(moneyAmount("1.234,56")).toBe(1234.56);
    expect(moneyAmount("15,00")).toBe(15);
    expect(moneyAmount("0,01")).toBe(0.01);
  });

  it("returns 0 for empty and invalid values", () => {
    expect(moneyAmount(null)).toBe(0);
    expect(moneyAmount(undefined)).toBe(0);
    expect(moneyAmount("")).toBe(0);
    expect(moneyAmount("abc")).toBe(0);
    expect(moneyAmount(NaN)).toBe(0);
  });
});

describe("money digit mask helpers", () => {
  it("treats typed digits as cents", () => {
    expect(centsFromDigitString("1")).toBe(1);
    expect(centsFromDigitString("1500")).toBe(1500);
    expect(centsFromDigitString("1.500")).toBe(1500);
    expect(centsFromDigitString("")).toBeNull();
  });

  it("formats display and canonical values", () => {
    expect(formatCentsDisplay(1)).toBe("0,01");
    expect(formatCentsDisplay(1500)).toBe("15,00");
    expect(formatCentsDisplay(123456)).toBe("1.234,56");
    expect(formatCentsCanonical(1500)).toBe("15");
    expect(formatCentsCanonical(1501)).toBe("15.01");
    expect(centsFromAmount("15")).toBe(1500);
    expect(centsFromAmount("15.01")).toBe(1501);
  });
});
