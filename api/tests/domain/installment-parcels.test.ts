import { describe, expect, it } from "vitest";
import {
  buildInstallmentParcels,
  countPaidParcels,
  installmentIsFinished,
  invoiceMonthForInstallmentNumber,
} from "../../src/domain/installment/index.js";

describe("buildInstallmentParcels", () => {
  it("maps cash payments from stored records", () => {
    const parcels = buildInstallmentParcels(
      {
        paymentMethod: "CASH",
        cardId: null,
        startDate: new Date(2026, 0, 10),
        currentInstallment: 1,
        totalInstallments: 3,
      },
      [
        { installmentNumber: 1, isPaid: true },
        { installmentNumber: 2, isPaid: false },
      ],
      []
    );

    expect(parcels).toHaveLength(3);
    expect(parcels[0]?.isPaid).toBe(true);
    expect(parcels[1]?.isPaid).toBe(false);
    expect(parcels[2]?.isPaid).toBe(false);
    expect(countPaidParcels(parcels)).toBe(1);
    expect(installmentIsFinished(parcels)).toBe(false);
  });

  it("derives card parcel status from paid invoices using closing day", () => {
    const parcels = buildInstallmentParcels(
      {
        paymentMethod: "CARD",
        cardId: "card-1",
        card: { closingDay: 15 },
        startDate: new Date(2026, 2, 15),
        currentInstallment: 1,
        totalInstallments: 3,
      },
      [],
      [
        { id: "inv-1", cardId: "card-1", month: 3, year: 2026, status: "PAGA" },
        { id: "inv-2", cardId: "card-1", month: 4, year: 2026, status: "ABERTA" },
      ]
    );

    expect(parcels[0]).toMatchObject({ number: 1, isPaid: true, invoiceId: "inv-1" });
    expect(parcels[1]).toMatchObject({ number: 2, isPaid: false, invoiceId: "inv-2" });
    expect(parcels[2]?.isPaid).toBe(false);
    expect(parcels[2]?.invoiceId).toBeNull();
  });

  it("maps post-closing charges to the next invoice month", () => {
    const installment = {
      paymentMethod: "CARD" as const,
      cardId: "card-1",
      card: { closingDay: 5 },
      startDate: new Date(2026, 5, 15),
      currentInstallment: 1,
      totalInstallments: 2,
    };

    expect(invoiceMonthForInstallmentNumber(installment, 1)).toEqual({ month: 7, year: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 2)).toEqual({ month: 8, year: 2026 });
  });
});

describe("invoiceMonthForInstallmentNumber", () => {
  it("offsets cash by calendar month of charge", () => {
    const installment = {
      paymentMethod: "CASH" as const,
      cardId: null,
      startDate: new Date(2026, 2, 15),
      currentInstallment: 2,
      totalInstallments: 6,
    };

    expect(invoiceMonthForInstallmentNumber(installment, 1)).toEqual({ month: 2, year: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 2)).toEqual({ month: 3, year: 2026 });
  });
});
