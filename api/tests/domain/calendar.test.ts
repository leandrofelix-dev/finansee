import { describe, expect, it } from "vitest";
import { chargeDateForInstallmentNumber } from "../../src/domain/card/billing-cycle.js";

describe("calendar cash installment dates", () => {
  it("uses charge date for cash parcels, not card due day", () => {
    const startDate = new Date(2026, 5, 15);
    const currentInstallment = 1;

    expect(
      chargeDateForInstallmentNumber(startDate, currentInstallment, 1).getDate()
    ).toBe(15);
    expect(
      chargeDateForInstallmentNumber(startDate, currentInstallment, 2).getMonth()
    ).toBe(6);
  });

  it("respects parcela inicial when offsetting charge dates", () => {
    const startDate = new Date(2026, 5, 15);
    const currentInstallment = 3;

    const thirdParcel = chargeDateForInstallmentNumber(startDate, currentInstallment, 3);
    const fourthParcel = chargeDateForInstallmentNumber(startDate, currentInstallment, 4);

    expect(thirdParcel.getFullYear()).toBe(2026);
    expect(thirdParcel.getMonth()).toBe(5);
    expect(fourthParcel.getMonth()).toBe(6);
  });
});
