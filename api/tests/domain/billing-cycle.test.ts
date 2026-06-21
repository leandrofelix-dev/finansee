import { describe, expect, it } from "vitest";
import {
  chargeDateForInstallmentNumber,
  invoiceMonthYearForChargeDate,
} from "../../src/domain/card/billing-cycle.js";

describe("invoiceMonthYearForChargeDate", () => {
  it("keeps charge before closing in the same invoice month", () => {
    expect(invoiceMonthYearForChargeDate(new Date(2026, 5, 3), 5)).toEqual({
      month: 6,
      year: 2026,
    });
  });

  it("moves charge after closing to next invoice month", () => {
    expect(invoiceMonthYearForChargeDate(new Date(2026, 5, 15), 5)).toEqual({
      month: 7,
      year: 2026,
    });
  });
});

describe("chargeDateForInstallmentNumber", () => {
  it("offsets charge dates by installment number", () => {
    expect(
      chargeDateForInstallmentNumber(new Date(2026, 5, 15), 1, 1).toISOString().slice(0, 10)
    ).toBe("2026-06-15");
    expect(
      chargeDateForInstallmentNumber(new Date(2026, 5, 15), 1, 2).toISOString().slice(0, 10)
    ).toBe("2026-07-15");
  });
});
