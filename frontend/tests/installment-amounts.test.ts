import { describe, expect, it } from "vitest";

import {
  installmentAmountsLeaveRemainder,
  parcelAmountFromTotal,
  parcelCountFromTotal,
  syncInstallmentAmounts,
  totalAmountFromParcel,
} from "@/lib/installment-amounts";

describe("installment-amounts", () => {
  it("calculates the stored parcel with floor cents", () => {
    expect(parcelAmountFromTotal(1200, 12)).toBe(100);
    expect(parcelAmountFromTotal(100, 3)).toBe(33.33);
    expect(parcelAmountFromTotal(100, 6)).toBe(16.66);
  });

  it("calculates total from parcel amount and count", () => {
    expect(totalAmountFromParcel(100, 12)).toBe(1200);
    expect(totalAmountFromParcel(33.33, 3)).toBe(99.99);
  });

  it("rounds the parcel count from total and parcel", () => {
    expect(parcelCountFromTotal(1000, 333.33)).toBe(3);
    expect(parcelCountFromTotal(10, 40)).toBe(1);
  });

  it("syncs the parcel when total and count are the inputs", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "600", valorParcela: "", quantidadeParcelas: "6" },
        "parcel"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "100", quantidadeParcelas: "6" });
  });

  it("syncs the total when parcel and count are the inputs", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "", valorParcela: "150", quantidadeParcelas: "4" },
        "total"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "150", quantidadeParcelas: "4" });
  });

  it("syncs the count when total and parcel are the inputs", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "1000", valorParcela: "250", quantidadeParcelas: "2" },
        "count"
      )
    ).toEqual({ valorTotal: "1000", valorParcela: "250", quantidadeParcelas: "4" });
  });

  it("keeps manual values when count is invalid", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "600", valorParcela: "50", quantidadeParcelas: "" },
        "parcel"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "50", quantidadeParcelas: "" });
  });

  it("flags a remainder when the parcel does not divide the total", () => {
    expect(installmentAmountsLeaveRemainder(100, 16.66, 6)).toBe(true);
    expect(installmentAmountsLeaveRemainder(600, 100, 6)).toBe(false);
  });
});
