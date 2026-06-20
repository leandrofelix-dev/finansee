import { describe, expect, it } from "vitest";
import {
  countPaidInstallments,
  getInstallmentProgress,
  installmentIsFinished,
  installmentNumberForMonth,
  invoiceMonthForInstallmentNumber,
} from "@/lib/installment-progress";

describe("installmentNumberForMonth", () => {
  it("computes installment number from start date", () => {
    const start = new Date(2026, 0, 15);
    const month = new Date(2026, 2, 1);
    expect(installmentNumberForMonth(start, 1, month)).toBe(3);
  });
});

describe("countPaidInstallments", () => {
  it("uses current installment for cash payments", () => {
    expect(
      countPaidInstallments(
        {
          paymentMethod: "CASH",
          startDate: "2026-01-10",
          currentInstallment: 3,
          totalInstallments: 7,
        },
        []
      )
    ).toBe(2);
  });

  it("counts only paid card invoices", () => {
    const installment = {
      paymentMethod: "CARD" as const,
      cardId: "card-1",
      startDate: "2026-03-01",
      currentInstallment: 1,
      totalInstallments: 4,
    };

    const invoices = [
      { cardId: "card-1", month: 3, year: 2026, status: "PAGA" },
      { cardId: "card-1", month: 4, year: 2026, status: "ABERTA" },
      { cardId: "card-1", month: 5, year: 2026, status: "PAGA" },
    ];

    expect(countPaidInstallments(installment, invoices)).toBe(2);
  });

  it("ignores open invoices even when current installment is advanced", () => {
    expect(
      countPaidInstallments(
        {
          paymentMethod: "CARD",
          cardId: "card-1",
          startDate: "2026-03-01",
          currentInstallment: 3,
          totalInstallments: 4,
        },
        [{ cardId: "card-1", month: 3, year: 2026, status: "ABERTA" }]
      )
    ).toBe(0);
  });
});

describe("invoiceMonthForInstallmentNumber", () => {
  it("maps installment numbers to invoice months", () => {
    const installment = {
      paymentMethod: "CARD" as const,
      cardId: "card-1",
      startDate: "2026-03-15",
      currentInstallment: 2,
      totalInstallments: 6,
    };

    expect(invoiceMonthForInstallmentNumber(installment, 1)).toEqual({ month: 2, year: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 2)).toEqual({ month: 3, year: 2026 });
    expect(invoiceMonthForInstallmentNumber(installment, 3)).toEqual({ month: 4, year: 2026 });
  });
});

describe("installmentIsFinished", () => {
  it("returns true when all installments are paid", () => {
    expect(
      installmentIsFinished(
        {
          paymentMethod: "CASH",
          startDate: "2026-01-10",
          currentInstallment: 4,
          totalInstallments: 3,
        },
        []
      )
    ).toBe(true);
  });

  it("returns false when installments remain", () => {
    expect(
      installmentIsFinished(
        {
          paymentMethod: "CARD",
          cardId: "card-1",
          startDate: "2026-01-10",
          currentInstallment: 1,
          totalInstallments: 4,
        },
        [{ cardId: "card-1", month: 1, year: 2026, status: "PAGA" }]
      )
    ).toBe(false);
  });
});

describe("getInstallmentProgress", () => {
  it("derives bar fill and labels from paid installments", () => {
    const progress = getInstallmentProgress(
      {
        paymentMethod: "CARD",
        cardId: "card-1",
        startDate: "2026-01-10",
        currentInstallment: 1,
        totalInstallments: 4,
      },
      [
        { cardId: "card-1", month: 1, year: 2026, status: "PAGA" },
        { cardId: "card-1", month: 2, year: 2026, status: "PAGA" },
      ]
    );

    expect(progress).toEqual({
      paid: 2,
      total: 4,
      remaining: 2,
      progress: 50,
      current: 3,
    });
  });
});
