import { describe, expect, it } from "vitest";
import {
  parseDateInputValue,
  parseLocalDate,
  toDateInputValue,
  toDateInputValueFromIso,
} from "@/lib/form-dates";

describe("local date input helpers", () => {
  it("formats local dates as YYYY-MM-DD", () => {
    expect(toDateInputValue(new Date(2026, 5, 20))).toBe("2026-06-20");
  });

  it("parses YYYY-MM-DD without UTC conversion", () => {
    const date = parseDateInputValue("2026-06-20");
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(5);
    expect(date?.getDate()).toBe(20);
  });

  it("parses ISO date prefixes locally", () => {
    const date = parseLocalDate("2026-06-20T15:00:00.000Z");
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(5);
    expect(date?.getDate()).toBe(20);
  });

  it("converts stored ISO dates to date input values without timezone drift", () => {
    expect(toDateInputValueFromIso("2026-06-20")).toBe("2026-06-20");
    expect(toDateInputValueFromIso("2026-01-01")).toBe("2026-01-01");
    expect(toDateInputValueFromIso("")).toBe("");
  });

  it("round-trips YYYY-MM-DD values through local parsing", () => {
    expect(toDateInputValue(parseLocalDate("2026-06-20")!)).toBe("2026-06-20");
    expect(toDateInputValueFromIso("2026-06-20T00:00:00.000Z")).toBe("2026-06-20");
    expect(toDateInputValue(new Date(2026, 5, 20))).toBe("2026-06-20");
  });

  it("keeps 09/09/2026 as the same civil day for America/Sao_Paulo display", () => {
    expect(toDateInputValueFromIso("2026-09-09")).toBe("2026-09-09");
    expect(toDateInputValueFromIso("2026-09-09T00:00:00.000Z")).toBe("2026-09-09");
    expect(parseLocalDate("2026-09-09")?.getDate()).toBe(9);
  });
});
