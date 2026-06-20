import { describe, expect, it } from "vitest";
import { buildFixedExpenseData } from "../../src/domain/fixed-expense/index.js";
import { buildIncomeData } from "../../src/domain/income/index.js";
import { buildInstallmentData } from "../../src/domain/installment/index.js";
import { installmentNumberForMonth } from "../../src/domain/finance/index.js";

describe("buildIncomeData", () => {
  it("creates non-recurring income", () => {
    const data = buildIncomeData({
      description: "Freela",
      amount: 1500,
      date: "2026-06-15",
    });
    expect(data.isRecurring).toBe(false);
    expect(data.recurrenceType).toBe("NONE");
    expect(data.amount).toBe(1500);
  });

  it("creates monthly recurring income", () => {
    const data = buildIncomeData({
      description: "Salário",
      amount: 5000,
      isRecurring: true,
      recurrenceType: "MONTHLY",
      recurrenceDay: 5,
    });
    expect(data.isRecurring).toBe(true);
    expect(data.recurrenceType).toBe("MONTHLY");
    expect(data.recurrenceDay).toBe(5);
  });

  it("rejects invalid weekly recurrence day", () => {
    expect(() =>
      buildIncomeData({
        description: "Salário",
        amount: 5000,
        isRecurring: true,
        recurrenceType: "WEEKLY",
        recurrenceDay: 9,
      })
    ).toThrow("Invalid recurrence day");
  });

  it("stores optional notes", () => {
    const withNotes = buildIncomeData({
      description: "Projeto design",
      notes: "Cliente ACME",
      amount: 1200,
      date: "2026-06-15",
    });
    expect(withNotes.notes).toBe("Cliente ACME");

    const withoutNotes = buildIncomeData({
      description: "Projeto design",
      notes: "   ",
      amount: 1200,
      date: "2026-06-15",
    });
    expect(withoutNotes.notes).toBeNull();
  });
});

describe("buildFixedExpenseData", () => {
  it("creates monthly fixed expense with variation margin", () => {
    const data = buildFixedExpenseData({
      description: "Aluguel",
      amount: 2000,
      categoryId: "cat-1",
      recurrenceType: "MONTHLY",
      recurrenceDay: 10,
      variationMargin: 5,
    });
    expect(data.amount).toBe(2000);
    expect(data.variationMargin).toBe(5);
    expect(data.dueDay).toBe(10);
  });

  it("rejects invalid recurrence type", () => {
    expect(() =>
      buildFixedExpenseData({
        description: "Test",
        amount: 100,
        categoryId: "cat-1",
        recurrenceType: "INVALID",
      })
    ).toThrow("Invalid recurrence type");
  });
});

describe("installmentNumberForMonth", () => {
  it("computes installment number from start date", () => {
    const start = new Date(2026, 0, 15);
    const month = new Date(2026, 2, 1);
    expect(installmentNumberForMonth(start, 1, month)).toBe(3);
  });
});

describe("buildInstallmentData", () => {
  it("requires card for card payment method", () => {
    expect(() =>
      buildInstallmentData({
        description: "TV",
        totalAmount: 1200,
        totalInstallments: 12,
        startDate: "2026-01-10",
        paymentMethod: "CARD",
        categoryId: "cat-1",
      })
    ).toThrow("Card is required");
  });

  it("creates cash installment without card", () => {
    const data = buildInstallmentData({
      description: "Curso",
      totalAmount: 600,
      totalInstallments: 6,
      startDate: "2026-03-01",
      paymentMethod: "CASH",
      paymentMethodDescription: "PIX mensal",
      categoryId: "cat-1",
    });

    expect(data.paymentMethod).toBe("CASH");
    expect(data.cardId).toBeNull();
    expect(data.paymentMethodDescription).toBe("PIX mensal");
  });
});
