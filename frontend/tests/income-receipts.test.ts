import { describe, expect, it } from "vitest";
import {
  buildIncomeInstallments,
  compareIncomesByRecurrenceType,
  incomeDisplayCategory,
  incomeHasUpcomingReceipt,
  incomeIsFullyPaid,
  incomeInstallmentParcelAmount,
  incomeInstallmentPlanTotal,
  incomeIsInstallmentPlan,
  incomeLastReceiptDate,
} from "@/lib/income-receipts";

const today = new Date(2026, 5, 20);

describe("incomeHasUpcomingReceipt", () => {
  it("keeps one-time incomes on or after today", () => {
    expect(
      incomeHasUpcomingReceipt({ isRecurring: false, date: "2026-06-25" }, today)
    ).toBe(true);
    expect(
      incomeHasUpcomingReceipt({ isRecurring: false, date: "2026-06-20" }, today)
    ).toBe(true);
  });

  it("hides one-time incomes before today", () => {
    expect(
      incomeHasUpcomingReceipt({ isRecurring: false, date: "2026-06-19" }, today)
    ).toBe(false);
  });

  it("keeps permanent recurring incomes", () => {
    expect(
      incomeHasUpcomingReceipt(
        {
          isRecurring: true,
          recurrenceType: "MONTHLY",
          recurrenceDay: 5,
          date: "2024-01-05",
        },
        today
      )
    ).toBe(true);
  });

  it("hides recurring incomes that already ended", () => {
    expect(
      incomeHasUpcomingReceipt(
        {
          isRecurring: true,
          recurrenceType: "MONTHLY",
          recurrenceDay: 5,
          date: "2026-01-05",
          endDate: "2026-05-05",
        },
        today
      )
    ).toBe(false);
  });

  it("respects recurrence count for the last receipt", () => {
    const income = {
      isRecurring: true,
      recurrenceType: "MONTHLY" as const,
      recurrenceDay: 10,
      recurrenceCount: 3,
      amount: 1000,
      date: "2026-01-10",
    };

    expect(incomeLastReceiptDate(income).getTime()).toBe(new Date(2026, 2, 10).getTime());
    expect(incomeHasUpcomingReceipt(income, today)).toBe(false);
  });

  it("builds installment rows for limited recurring incomes", () => {
    const income = {
      isRecurring: true,
      recurrenceType: "MONTHLY" as const,
      recurrenceCount: 2,
      amount: 1500,
      date: "2026-06-05",
    };

    expect(incomeIsInstallmentPlan(income)).toBe(true);
    const installments = buildIncomeInstallments(income, today);
    expect(installments).toHaveLength(2);
    expect(installments[0]?.isPaid).toBe(true);
    expect(installments[1]?.isPaid).toBe(false);
    expect(incomeIsFullyPaid(income, today)).toBe(false);
    expect(incomeInstallmentParcelAmount(income)).toBe(1500);
    expect(incomeInstallmentPlanTotal(income)).toBe(3000);
  });

  it("marks installment plans as fully paid when all parcels are in the past", () => {
    const income = {
      isRecurring: true,
      recurrenceType: "MONTHLY" as const,
      recurrenceCount: 2,
      amount: 1500,
      date: "2026-03-05",
    };

    expect(incomeIsFullyPaid(income, today)).toBe(true);
    expect(incomeHasUpcomingReceipt(income, today)).toBe(false);
  });

  it("sorts incomes by display category", () => {
    const incomes = [
      {
        description: "Projeto parcelado",
        isRecurring: true,
        recurrenceType: "MONTHLY" as const,
        recurrenceCount: 2,
        date: "2026-01-01",
      },
      { description: "Anual permanente", isRecurring: true, recurrenceType: "YEARLY", date: "2026-01-01" },
      { description: "Isolada", isRecurring: false, date: "2026-07-01" },
      { description: "Mensal permanente", isRecurring: true, recurrenceType: "MONTHLY", date: "2026-01-05" },
      { description: "Semanal permanente", isRecurring: true, recurrenceType: "WEEKLY", date: "2026-01-01" },
    ];

    expect(incomes.sort(compareIncomesByRecurrenceType).map((income) => income.description)).toEqual([
      "Semanal permanente",
      "Mensal permanente",
      "Anual permanente",
      "Isolada",
      "Projeto parcelado",
    ]);
    expect(incomeDisplayCategory({ isRecurring: true, recurrenceType: "MONTHLY", date: "2026-01-01" })).toBe(0);
    expect(incomeDisplayCategory({ isRecurring: false, date: "2026-01-01" })).toBe(1);
    expect(
      incomeDisplayCategory({
        isRecurring: true,
        recurrenceType: "MONTHLY",
        recurrenceCount: 2,
        date: "2026-01-01",
      })
    ).toBe(2);
  });
});
