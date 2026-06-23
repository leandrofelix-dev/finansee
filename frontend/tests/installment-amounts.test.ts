import { describe, expect, it } from "vitest";

import {
  parcelAmountFromTotal,
  syncInstallmentAmounts,
  totalAmountFromParcel,
} from "@/lib/installment-amounts";

describe("installment-amounts", () => {
  it("calculates parcel amount from total and count", () => {
    expect(parcelAmountFromTotal(1200, 12)).toBe(100);
    expect(parcelAmountFromTotal(100, 3)).toBe(33.33);
  });

  it("calculates total from parcel amount and count", () => {
    expect(totalAmountFromParcel(100, 12)).toBe(1200);
    expect(totalAmountFromParcel(33.33, 3)).toBe(99.99);
  });

  it("syncs derived parcel when total is the driver", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "600", valorParcela: "", quantidadeParcelas: "6" },
        "total"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "100" });
  });

  it("syncs derived total when parcel is the driver", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "", valorParcela: "150", quantidadeParcelas: "4" },
        "parcel"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "150" });
  });

  it("keeps manual values when count is invalid", () => {
    expect(
      syncInstallmentAmounts(
        { valorTotal: "600", valorParcela: "50", quantidadeParcelas: "" },
        "total"
      )
    ).toEqual({ valorTotal: "600", valorParcela: "50" });
  });
});
