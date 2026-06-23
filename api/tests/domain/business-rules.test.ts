import { describe, expect, it } from "vitest";
import { buildDebtData } from "../../src/domain/debt/index.js";
import { buildFixedExpenseData } from "../../src/domain/fixed-expense/index.js";
import { buildIncomeData } from "../../src/domain/income/index.js";
import { buildInstallmentData } from "../../src/domain/installment/index.js";
import { installmentNumberForMonth } from "../../src/domain/finance/index.js";
import { moneyAmount } from "../../src/domain/money.js";

describe("buildIncomeData", () => {
  it("creates non-recurring income", () => {
    const data = buildIncomeData({
      descricao: "Freela",
      valor: 1500,
      data: "2026-06-15",
    });
    expect(data.recorrente).toBe(false);
    expect(data.tipoRecorrencia).toBe("NENHUMA");
    expect(moneyAmount(data.valor)).toBe(1500);
  });

  it("creates monthly recurring income", () => {
    const data = buildIncomeData({
      descricao: "Salário",
      valor: 5000,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 5,
    });
    expect(data.recorrente).toBe(true);
    expect(data.tipoRecorrencia).toBe("MENSAL");
    expect(data.diaRecorrencia).toBe(5);
  });

  it("accepts legacy recorrente alias when tipoRecorrencia is absent", () => {
    const data = buildIncomeData({
      descricao: "Salário",
      valor: 5000,
      recorrente: true,
      diaRecorrencia: 5,
    });
    expect(data.recorrente).toBe(true);
    expect(data.tipoRecorrencia).toBe("MENSAL");
  });

  it("rejects invalid weekly recurrence day", () => {
    expect(() =>
      buildIncomeData({
        descricao: "Salário",
        valor: 5000,
        recorrente: true,
        tipoRecorrencia: "SEMANAL",
        diaRecorrencia: 9,
      })
    ).toThrow("Invalid recurrence day");
  });

  it("stores optional notes", () => {
    const withNotes = buildIncomeData({
      descricao: "Projeto design",
      observacoes: "Cliente ACME",
      valor: 1200,
      data: "2026-06-15",
    });
    expect(withNotes.observacoes).toBe("Cliente ACME");

    const withoutNotes = buildIncomeData({
      descricao: "Projeto design",
      observacoes: "   ",
      valor: 1200,
      data: "2026-06-15",
    });
    expect(withoutNotes.observacoes).toBeNull();
  });
});

describe("buildFixedExpenseData", () => {
  it("creates monthly fixed expense with variation margin", () => {
    const data = buildFixedExpenseData({
      descricao: "Aluguel",
      valor: 2000,
      categoriaId: "cat-1",
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 10,
      margemVariacao: 5,
    });
    expect(moneyAmount(data.valor)).toBe(2000);
    expect(data.margemVariacao).toBe(5);
    expect(data.diaVencimento).toBe(10);
  });

  it("rejects invalid recurrence type", () => {
    expect(() =>
      buildFixedExpenseData({
        descricao: "Test",
        valor: 100,
        categoriaId: "cat-1",
        tipoRecorrencia: "INVALID",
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
        descricao: "TV",
        valorTotal: 1200,
        quantidadeParcelas: 12,
        dataInicio: "2026-01-10",
        formaPagamento: "CARTAO",
        categoriaId: "cat-1",
      })
    ).toThrow("Card is required");
  });

  it("creates cash installment without card", () => {
    const data = buildInstallmentData({
      descricao: "Curso",
      valorTotal: 600,
      quantidadeParcelas: 6,
      dataInicio: "2026-03-01",
      formaPagamento: "DINHEIRO",
      descricaoFormaPagamento: "PIX mensal",
      categoriaId: "cat-1",
    });

    expect(data.formaPagamento).toBe("DINHEIRO");
    expect(data.cartaoId).toBeNull();
    expect(data.descricaoFormaPagamento).toBe("PIX mensal");
  });
});

describe("buildDebtData", () => {
  it("RN-134: nulls recurring-only fields for isolated debt", () => {
    const data = buildDebtData({
      descricao: "Empréstimo",
      valor: 500,
      recorrente: false,
      data: "2026-06-15",
      diaVencimento: 10,
      dataFim: "2026-12-31",
      pago: true,
    });

    expect(data.recorrente).toBe(false);
    expect(data.diaVencimento).toBeNull();
    expect(data.dataFim).toBeNull();
    expect(data.pago).toBe(true);
  });

  it("RN-135: recurring debt ignores pago flag on create payload", () => {
    const data = buildDebtData({
      descricao: "Financiamento",
      valor: 800,
      recorrente: true,
      data: "2026-01-01",
      diaVencimento: 5,
      pago: true,
    });

    expect(data.recorrente).toBe(true);
    expect(data.diaVencimento).toBe(5);
    expect(data.pago).toBe(false);
  });
});
