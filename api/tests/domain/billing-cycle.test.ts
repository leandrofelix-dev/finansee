import { describe, expect, it } from "vitest";
import {
  chargeDateForInstallmentNumber,
  currentInstallmentFromPurchaseDate,
  installmentParcelInInvoiceMonth,
  invoiceMonthYearForChargeDate,
} from "../../src/domain/card/billing-cycle.js";

function localDate(year: number, month: number, day: number) {
  return new Date(year, month - 1, day);
}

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

  it("maps purchase 28/01 after closing day 5 to February invoice (RN-026a)", () => {
    expect(invoiceMonthYearForChargeDate(localDate(2026, 1, 28), 5)).toEqual({
      month: 2,
      year: 2026,
    });
  });

  it("maps purchase 06/01 after closing day 5 to February invoice", () => {
    expect(invoiceMonthYearForChargeDate(localDate(2026, 1, 6), 5)).toEqual({
      month: 2,
      year: 2026,
    });
  });

  it("maps purchase on closing day 05/01 to January invoice (RN04)", () => {
    expect(invoiceMonthYearForChargeDate(localDate(2026, 1, 5), 5)).toEqual({
      month: 1,
      year: 2026,
    });
  });

  it("rolls year when charge is after December closing", () => {
    expect(invoiceMonthYearForChargeDate(localDate(2026, 12, 20), 5)).toEqual({
      month: 1,
      year: 2027,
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

  it("clamps day 31 to last day of February (RN-150)", () => {
    const parcel2 = chargeDateForInstallmentNumber(localDate(2026, 1, 31), 1, 2);
    expect(parcel2.getFullYear()).toBe(2026);
    expect(parcel2.getMonth()).toBe(1);
    expect(parcel2.getDate()).toBe(28);
  });
});

describe("installmentParcelInInvoiceMonth", () => {
  it("includes parcel 1 in February invoice for Jan 28 purchase", () => {
    expect(
      installmentParcelInInvoiceMonth({
        startDate: localDate(2026, 1, 28),
        currentInstallment: 1,
        totalInstallments: 3,
        installmentNumber: 1,
        invoiceMonth: 2,
        invoiceYear: 2026,
        closingDay: 5,
      })
    ).toBe(true);
  });
});

describe("currentInstallmentFromPurchaseDate", () => {
  it("counts monthly cycles from purchase date", () => {
    const purchase = new Date(2026, 0, 15);

    expect(currentInstallmentFromPurchaseDate(purchase, new Date(2026, 0, 20), 12)).toBe(1);
    expect(currentInstallmentFromPurchaseDate(purchase, new Date(2026, 1, 10), 12)).toBe(1);
    expect(currentInstallmentFromPurchaseDate(purchase, new Date(2026, 1, 20), 12)).toBe(2);
    expect(currentInstallmentFromPurchaseDate(purchase, new Date(2027, 0, 20), 5)).toBe(5);
  });
});
