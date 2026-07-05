import { describe, expect, it } from "vitest";
import {
  installmentNumberForMonth,
  toDateKey,
  toDateKeyFromLocal,
} from "../../src/domain/finance/finance.js";
import {
  fixedExpenseAmountForPeriod,
  fixedExpenseIsPaidForPeriod,
  incomeAmountForPeriod,
  invoiceEffectiveTotalForPeriod,
  invoiceRemainingForPeriod,
} from "../../src/domain/finance/finance-period-helpers.js";
import { getFinancialPeriodRange } from "../../src/domain/finance/financial-period.js";

describe("installmentNumberForMonth", () => {
  it("computes current installment from purchase month", () => {
    const dataInicio = new Date(2026, 0, 28);
    expect(installmentNumberForMonth(dataInicio, 1, new Date(2026, 2, 1))).toBe(3);
  });
});

describe("date key helpers", () => {
  it("builds stable YYYY-MM-DD keys", () => {
    expect(toDateKey(2026, 6, 5)).toBe("2026-06-05");
    expect(toDateKeyFromLocal(new Date(2026, 5, 18))).toBe("2026-06-18");
  });
});

describe("finance period helpers", () => {
  const period = getFinancialPeriodRange(1, new Date(2026, 5, 15));

  it("sums income occurring in period", () => {
    const amount = incomeAmountForPeriod(
      {
        valor: 8000,
        recorrente: true,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 5,
        mesRecorrencia: null,
        quantidadeRecorrencias: null,
        data: new Date(2026, 0, 5),
        dataFim: null,
      },
      period
    );

    expect(amount).toBe(8000);
  });

  it("uses fixed expense payment status for period totals", () => {
    const fixedExpense = {
      valor: 100,
      margemVariacao: 0,
      tipoRecorrencia: "MENSAL",
      diaRecorrencia: 10,
      mesRecorrencia: null,
      diaVencimento: 10,
      dataInicio: new Date(2026, 0, 1),
      dataFim: null,
      ativo: true,
      pagamentos: [{ mes: 6, ano: 2026, pago: true }],
    };

    expect(fixedExpenseAmountForPeriod(fixedExpense, period)).toBe(100);
    expect(fixedExpenseIsPaidForPeriod(fixedExpense, { month: 6, year: 2026 })).toBe(true);
  });

  it("uses manual invoice amount in period totals", () => {
    const invoices = [
      {
        cartaoId: "card-1",
        valorReal: 900,
        valorEsperado: 1200,
        valorRealManual: true,
        status: "ABERTA",
        mes: 6,
        ano: 2026,
        cartao: { diaVencimento: 12 },
      },
    ];

    expect(invoiceEffectiveTotalForPeriod(invoices, period)).toBe(900);
    expect(invoiceRemainingForPeriod(invoices, [], period)).toBe(900);
  });

  it("ignores paid invoices when computing remaining amount", () => {
    const invoices = [
      {
        cartaoId: "card-1",
        valorReal: 900,
        valorEsperado: 900,
        valorRealManual: false,
        status: "PAGA",
        mes: 6,
        ano: 2026,
        cartao: { diaVencimento: 12 },
      },
    ];

    expect(invoiceRemainingForPeriod(invoices, [], period)).toBe(0);
  });
});
