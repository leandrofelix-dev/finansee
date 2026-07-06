import { describe, expect, it } from "vitest";
import {
  buildIncomeInstallments,
  buildPeriodIncomeReceipts,
  compareIncomesByRecurrenceType,
  groupPeriodIncomeReceipts,
  incomeAmountForMonth,
  incomeAmountForPeriod,
  incomeDisplayCategory,
  incomeHasUpcomingReceipt,
  incomeIsFullyPaid,
  incomeInstallmentParcelAmount,
  incomeInstallmentPlanTotal,
  incomeInstallmentRemainingTotal,
  incomeIsInstallmentPlan,
  incomeLastReceiptDate,
  getMonthRange,
  periodRangeFromAdvice,
  totalIncomeForMonth,
  totalIncomeForPeriod,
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
      valor: 200200.5,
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

describe("incomeAmountForMonth", () => {
  const june2026 = getMonthRange(new Date(2026, 5, 15));

  it("counts one-time incomes in the month", () => {
    expect(
      incomeAmountForMonth({ recorrente: false, valor: 500, data: "2026-06-10" }, june2026)
    ).toBe(500);
    expect(
      incomeAmountForMonth({ recorrente: false, valor: 500, data: "2026-07-01" }, june2026)
    ).toBe(0);
  });

  it("counts monthly recurring incomes", () => {
    expect(
      incomeAmountForMonth(
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          valor: 3000,
          data: "2024-01-05",
        },
        june2026
      )
    ).toBe(3000);
  });

  it("counts weekly recurring incomes in the month", () => {
    expect(
      incomeAmountForMonth(
        {
          recorrente: true,
          tipoRecorrencia: "SEMANAL",
          diaRecorrencia: 1,
          valor: 100,
          data: "2026-01-05",
        },
        june2026
      )
    ).toBe(500);
  });

  it("respects installment plan limits", () => {
    const income = {
      recorrente: true,
      tipoRecorrencia: "MENSAL" as const,
      quantidadeRecorrencias: 3,
      valor: 1500,
      data: "2026-01-10",
    };

    expect(incomeAmountForMonth(income, getMonthRange(new Date(2026, 2, 1)))).toBe(1500);
    expect(incomeAmountForMonth(income, june2026)).toBe(0);
  });

  it("sums all incomes for the month", () => {
    const total = totalIncomeForMonth(
      [
        { recorrente: false, valor: 800, data: "2026-06-20" },
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          diaRecorrencia: 5,
          valor: 3000,
          data: "2024-01-05",
        },
      ],
      new Date(2026, 5, 15)
    );

    expect(total).toBe(3800);
  });
});

describe("incomeAmountForPeriod", () => {
  const julAugPeriod = periodRangeFromAdvice({
    inicio: "2026-07-12",
    fim: "2026-08-11",
  });

  it("builds a period range from advice dates", () => {
    expect(julAugPeriod?.start).toEqual(new Date(2026, 6, 12));
    expect(julAugPeriod?.end.getDate()).toBe(11);
    expect(julAugPeriod?.end.getMonth()).toBe(7);
  });

  it("parses ISO period boundaries without shifting the end calendar day", () => {
    const period = periodRangeFromAdvice({
      inicio: "2026-07-12T03:00:00.000Z",
      fim: "2026-08-12T02:59:59.999Z",
    });

    expect(period?.start.getDate()).toBe(12);
    expect(period?.start.getMonth()).toBe(6);
    expect(period?.end.getDate()).toBe(11);
    expect(period?.end.getMonth()).toBe(7);
  });

  it("counts installment incomes on their last day in the period", () => {
    expect(
      incomeAmountForPeriod(
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          quantidadeRecorrencias: 2,
          valor: 650,
          data: "2026-06-24",
          dataFim: "2026-07-24",
        },
        julAugPeriod!
      )
    ).toBe(650);
  });

  it("lists receipts with dates for the financial period", () => {
    const receipts = buildPeriodIncomeReceipts(
      [
        { id: "inc-1", descricao: "Salário", recorrente: true, tipoRecorrencia: "MENSAL", diaRecorrencia: 12, valor: 5500, data: "2024-01-12" },
        {
          id: "inc-2",
          descricao: "Projeto Cantina Kariri",
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          quantidadeRecorrencias: 2,
          valor: 650,
          data: "2026-06-24",
          dataFim: "2026-07-24",
        },
      ],
      julAugPeriod!
    );

    expect(receipts).toHaveLength(2);
    expect(receipts[0]?.description).toBe("Salário");
    expect(receipts[0]?.resourceId).toBe("inc-1");
    expect(receipts[0]?.href).toBe("/incomes");
    expect(receipts[0]?.date.getFullYear()).toBe(2026);
    expect(receipts[0]?.date.getMonth()).toBe(6);
    expect(receipts[0]?.date.getDate()).toBe(12);
    expect(receipts[1]?.kind).toBe("parcelada");
    expect(receipts[1]?.detailLabel).toBe("Parcela 2/2");
    expect(totalIncomeForPeriod(
      [
        { recorrente: true, tipoRecorrencia: "MENSAL", diaRecorrencia: 12, valor: 5500, data: "2024-01-12" },
        {
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          quantidadeRecorrencias: 2,
          valor: 650,
          data: "2026-06-24",
          dataFim: "2026-07-24",
        },
      ],
      julAugPeriod!
    )).toBe(6150);
  });

  it("groups receipts by income kind", () => {
    const receipts = buildPeriodIncomeReceipts(
      [
        { id: "inc-1", descricao: "Salário", recorrente: true, tipoRecorrencia: "MENSAL", diaRecorrencia: 12, valor: 5500, data: "2024-01-12" },
        { id: "inc-3", descricao: "Monitor Leo", recorrente: false, valor: 600, data: "2026-07-30" },
        {
          id: "inc-2",
          descricao: "Projeto Cantina Kariri",
          recorrente: true,
          tipoRecorrencia: "MENSAL",
          quantidadeRecorrencias: 2,
          valor: 650,
          data: "2026-06-24",
        },
      ],
      julAugPeriod!
    );

    const sections = groupPeriodIncomeReceipts(receipts);
    expect(sections.map((section) => section.kind)).toEqual(["recorrente", "parcelada", "isolada"]);
    expect(sections[0]?.receipts[0]?.detailLabel).toBe("Mensal");
    expect(sections[1]?.receipts[0]?.detailLabel).toMatch(/^Parcela /);
    expect(sections[2]?.title).toBe("Entradas isoladas");
  });
});
