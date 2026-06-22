import { describe, expect, it } from "vitest";
import {
  buildIncomeInstallments,
  compareIncomesByRecurrenceType,
  incomeDisplayCategory,
  incomeHasUpcomingReceipt,
  incomeIsFullyPaid,
  incomeInstallmentParcelAmount,
  incomeInstallmentPlanTotal,
  incomeInstallmentRemainingTotal,
  incomeIsInstallmentPlan,
  incomeLastReceiptDate,
} from "@/lib/income-receipts";

const today = new Date(2026, 5, 20);

describe("incomeHasUpcomingReceipt", () => {
  it("keeps one-time incomes on or after today", () => {
    expect(
      incomeHasUpcomingReceipt({ recorrente: false, data: "2026-06-25" }, today)
    ).toBe(true);
    expect(
      incomeHasUpcomingReceipt({ recorrente: false, data: "2026-06-20" }, today)
    ).toBe(true);
  });

  it("hides one-time incomes before today", () => {
    expect(
      incomeHasUpcomingReceipt({ recorrente: false, data: "2026-06-19" }, today)
    ).toBe(false);
  });

  it("keeps permanent recurring incomes", () => {
    expect(
      incomeHasUpcomingReceipt(
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          data: "2024-01-05",
        },
        today
      )
    ).toBe(true);
  });

  it("hides recurring incomes that already ended", () => {
    expect(
      incomeHasUpcomingReceipt(
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          data: "2026-01-05",
          dataFim: "2026-05-05",
        },
        today
      )
    ).toBe(false);
  });

  it("respects recurrence count for the last receipt", () => {
    const income = {
      recorrente: true,
      tipoRecorrencia: "MENSAL" as const,
      diaRecorrencia: 10,
      quantidadeRecorrencias: 3,
      valor: 1000,
      data: "2026-01-10",
    };

    expect(incomeLastReceiptDate(income).getTime()).toBe(new Date(2026, 2, 10).getTime());
    expect(incomeHasUpcomingReceipt(income, today)).toBe(false);
  });

  it("builds installment rows for limited recurring incomes", () => {
    const income = {
      recorrente: true,
      tipoRecorrencia: "MENSAL" as const,
      quantidadeRecorrencias: 2,
      valor: 1500,
      data: "2026-06-05",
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

  it("sums remaining installments with string decimal values", () => {
    const income = {
      recorrente: true,
      tipoRecorrencia: "MENSAL" as const,
      quantidadeRecorrencias: 3,
      valor: "200200.5",
      data: "2026-07-05",
    };

    expect(incomeInstallmentPlanTotal(income)).toBe(600601.5);
    expect(incomeInstallmentRemainingTotal(income, new Date(2026, 5, 20))).toBe(600601.5);
  });

  it("marks installment plans as fully paid when all parcels are in the past", () => {
    const income = {
      recorrente: true,
      tipoRecorrencia: "MENSAL" as const,
      quantidadeRecorrencias: 2,
      valor: 1500,
      data: "2026-03-05",
    };

    expect(incomeIsFullyPaid(income, today)).toBe(true);
    expect(incomeHasUpcomingReceipt(income, today)).toBe(false);
  });

  it("sorts incomes by display category", () => {
    const incomes = [
      {
        descricao: "Projeto parcelado",
        recorrente: true,
        tipoRecorrencia: "MENSAL" as const,
        quantidadeRecorrencias: 2,
        data: "2026-01-01",
      },
      { descricao: "Anual permanente", recorrente: true, tipoRecorrencia: "ANUAL", data: "2026-01-01" },
      { descricao: "Isolada", recorrente: false, data: "2026-07-01" },
      { descricao: "Mensal permanente", recorrente: true, tipoRecorrencia: "MENSAL", data: "2026-01-05" },
      { descricao: "Semanal permanente", recorrente: true, tipoRecorrencia: "SEMANAL", data: "2026-01-01" },
    ];

    expect(incomes.sort(compareIncomesByRecurrenceType).map((income) => income.descricao)).toEqual([
      "Semanal permanente",
      "Mensal permanente",
      "Anual permanente",
      "Isolada",
      "Projeto parcelado",
    ]);
    expect(incomeDisplayCategory({ recorrente: true, tipoRecorrencia: "MENSAL", data: "2026-01-01" })).toBe(0);
    expect(incomeDisplayCategory({ recorrente: false, data: "2026-01-01" })).toBe(1);
    expect(
      incomeDisplayCategory({
        recorrente: true,
        tipoRecorrencia: "MENSAL",
        quantidadeRecorrencias: 2,
        data: "2026-01-01",
      })
    ).toBe(2);
  });
});
