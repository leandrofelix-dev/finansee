import { describe, expect, it } from "vitest";
import {
  countPaidInstallments,
  getInstallmentParcels,
  getInstallmentProgress,
  installmentIsFinished,
  summarizeInstallments,
} from "@/lib/installment-progress";

const sampleParcels = [
  { numero: 1, pago: true, mes: 1, ano: 2026, faturaCartaoId: null },
  { numero: 2, pago: true, mes: 2, ano: 2026, faturaCartaoId: null },
  { numero: 3, pago: false, mes: 3, ano: 2026, faturaCartaoId: null },
  { numero: 4, pago: false, mes: 4, ano: 2026, faturaCartaoId: null },
];

describe("getInstallmentParcels", () => {
  it("sorts parcels by installment number", () => {
    expect(
      getInstallmentParcels({
        quantidadeParcelas: 3,
        parcelas: [
          { numero: 3, pago: false, mes: 8, ano: 2026, faturaCartaoId: null },
          { numero: 1, pago: true, mes: 6, ano: 2026, faturaCartaoId: null },
          { numero: 2, pago: false, mes: 7, ano: 2026, faturaCartaoId: null },
        ],
      }).map((parcel) => parcel.numero)
    ).toEqual([1, 2, 3]);
  });
});

describe("countPaidInstallments", () => {
  it("counts paid parcels from API payload", () => {
    expect(
      countPaidInstallments({
        quantidadeParcelas: 4,
        parcelas: sampleParcels,
      })
    ).toBe(2);
  });

  it("returns zero when parcels are missing", () => {
    expect(countPaidInstallments({ quantidadeParcelas: 4 })).toBe(0);
  });
});

describe("installmentIsFinished", () => {
  it("returns true when every parcel is paid", () => {
    expect(
      installmentIsFinished({
        quantidadeParcelas: 2,
        parcelas: [
          { numero: 1, pago: true, mes: 1, ano: 2026 },
          { numero: 2, pago: true, mes: 2, ano: 2026 },
        ],
      })
    ).toBe(true);
  });

  it("returns false when any parcel remains unpaid", () => {
    expect(
      installmentIsFinished({
        quantidadeParcelas: 4,
        parcelas: sampleParcels,
      })
    ).toBe(false);
  });
});

describe("getInstallmentProgress", () => {
  it("derives bar fill and labels from parcels", () => {
    const progress = getInstallmentProgress({
      quantidadeParcelas: 4,
      parcelas: sampleParcels,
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
          quantidadeParcelas: 4,
          valorParcela: 100,
          parcelas: sampleParcels,
        },
      ],
      { inicio: "2026-03-01", fim: "2026-03-31", rotulo: "01/03 – 31/03" }
    );

    expect(summary.monthTotal).toBe(100);
    expect(summary.remainingTotal).toBe(200);
    expect(summary.count).toBe(1);
  });
});
