import { describe, expect, it } from "vitest";
import {
  countPaidInstallments,
  getInstallmentProgress,
  installmentIsFinished,
  summarizeInstallments,
} from "@/lib/installment-progress";

const sampleParcels = [
  { number: 1, isPaid: true, month: 1, year: 2026, invoiceId: null },
  { number: 2, isPaid: true, month: 2, year: 2026, invoiceId: null },
  { number: 3, isPaid: false, month: 3, year: 2026, invoiceId: null },
  { number: 4, isPaid: false, month: 4, year: 2026, invoiceId: null },
];

describe("countPaidInstallments", () => {
  it("counts paid parcels from API payload", () => {
    expect(
      countPaidInstallments({
        totalInstallments: 4,
        parcels: sampleParcels,
      })
    ).toBe(2);
  });

  it("returns zero when parcels are missing", () => {
    expect(countPaidInstallments({ totalInstallments: 4 })).toBe(0);
  });
});

describe("installmentIsFinished", () => {
  it("returns true when every parcel is paid", () => {
    expect(
      installmentIsFinished({
        totalInstallments: 2,
        parcels: [
          { number: 1, isPaid: true, month: 1, year: 2026 },
          { number: 2, isPaid: true, month: 2, year: 2026 },
        ],
      })
    ).toBe(true);
  });

  it("returns false when any parcel remains unpaid", () => {
    expect(
      installmentIsFinished({
        totalInstallments: 4,
        parcels: sampleParcels,
      })
    ).toBe(false);
  });
});

describe("getInstallmentProgress", () => {
  it("derives bar fill and labels from parcels", () => {
    const progress = getInstallmentProgress({
      totalInstallments: 4,
      parcels: sampleParcels,
    });

    expect(progress).toEqual({
      paid: 2,
      total: 4,
      remaining: 2,
      progress: 50,
      current: 3,
    });
  });
});

describe("summarizeInstallments", () => {
  it("sums unpaid parcels in period months and remaining total", () => {
    const summary = summarizeInstallments(
      [
        {
          totalInstallments: 4,
          amountPerInstallment: 100,
          parcels: sampleParcels,
        },
      ],
      { start: "2026-03-01", end: "2026-03-31", label: "01/03 – 31/03" }
    );

    expect(summary.monthTotal).toBe(100);
    expect(summary.remainingTotal).toBe(200);
    expect(summary.count).toBe(1);
  });
});
