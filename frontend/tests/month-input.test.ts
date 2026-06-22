import { describe, expect, it } from "vitest";
import {
  formatMonthYearLabel,
  parseMonthInputValue,
  toMonthInputValue,
  toMonthInputValueFromIso,
} from "@/lib/form-dates";

describe("month input helpers", () => {
  it("formats a date as YYYY-MM", () => {
    expect(toMonthInputValue(new Date(2026, 5, 15))).toBe("2026-06");
  });

  it("parses YYYY-MM values", () => {
    expect(parseMonthInputValue("2026-06")).toEqual({ year: 2026, month: 6 });
    expect(parseMonthInputValue("")).toBeUndefined();
    expect(parseMonthInputValue("2026-13")).toBeUndefined();
  });

  it("derives month values from ISO date strings without timezone drift", () => {
    expect(toMonthInputValueFromIso("2026-06-20")).toBe("2026-06");
    expect(toMonthInputValueFromIso("2026-01-01")).toBe("2026-01");
    expect(toMonthInputValueFromIso(null)).toBe("");
  });

  it("formats month labels in pt-BR", () => {
    expect(formatMonthYearLabel(2026, 6)).toMatch(/junho de 2026/i);
  });
});
