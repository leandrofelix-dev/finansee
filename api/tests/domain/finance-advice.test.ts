import { describe, expect, it } from "vitest";
import {
  installmentNumberForMonth,
  toDateKey,
  toDateKeyFromLocal,
  trimLeadingEmptyCashflowPoints,
} from "../../src/domain/finance/finance.js";
import {
  computeMiscAllowance,
  fixedExpenseAmountForPeriod,
  fixedExpenseIsPaidForPeriod,
  incomeAmountForPeriod,
  invoiceEffectiveTotalForPeriod,
  invoiceIsDueInPeriod,
  invoicePaidTotalForPeriod,
  invoiceRemainingForPeriod,
} from "../../src/domain/finance/finance-period-helpers.js";
import { getFinancialPeriodRange, isCalendarDateInPeriod } from "../../src/domain/finance/financial-period.js";

describe("installmentNumberForMonth", () => {
  it("computes current installment from purchase month", () => {
    const dataInicio = new Date(2026, 0, 28);
    expect(installmentNumberForMonth(dataInicio, 1, new Date(2026, 2, 1))).toBe(3);
  });
});

describe("trimLeadingEmptyCashflowPoints", () => {
  it("keeps all periods when activity starts at the oldest month", () => {
    const points = [
      { month: "jul. de 25", income: 100, expense: 0 },
      { month: "ago. de 25", income: 0, expense: 50 },
      { month: "set. de 25", income: 0, expense: 0 },
    ];

    expect(trimLeadingEmptyCashflowPoints(points)).toEqual(points);
  });

  it("drops leading empty months until the first activity", () => {
    const points = [
      { month: "jul. de 25", income: 0, expense: 0 },
      { month: "ago. de 25", income: 0, expense: 0 },
      { month: "set. de 25", income: 200, expense: 80 },
      { month: "out. de 25", income: 0, expense: 0 },
      { month: "nov. de 25", income: 150, expense: 40 },
    ];

    expect(trimLeadingEmptyCashflowPoints(points)).toEqual([
      { month: "set. de 25", income: 200, expense: 80 },
      { month: "out. de 25", income: 0, expense: 0 },
      { month: "nov. de 25", income: 150, expense: 40 },
    ]);
  });

  it("returns empty when there is no activity in the window", () => {
    expect(
      trimLeadingEmptyCashflowPoints([
        { month: "jul. de 25", income: 0, expense: 0 },
        { month: "ago. de 25", income: 0, expense: 0 },
      ])
    ).toEqual([]);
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

  it("counts recurring income on its dataFim day", () => {
    const julAugPeriod = getFinancialPeriodRange(12, new Date(2026, 6, 20));

    const amount = incomeAmountForPeriod(
      {
        valor: 650,
        recorrente: true,
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: 24,
        mesRecorrencia: null,
        quantidadeRecorrencias: 2,
        data: new Date(2026, 5, 24, 12, 0, 0, 0),
        dataFim: new Date(2026, 6, 24, 0, 0, 0, 0),
      },
      julAugPeriod
    );

    expect(amount).toBe(650);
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

  it("keeps card purchases inside the invoice instead of subtracting them again", () => {
    const invoices = [
      {
        cartaoId: "card-1",
        valorReal: 500,
        valorEsperado: 500,
        valorRealManual: false,
        status: "ABERTA",
        mes: 6,
        ano: 2026,
        cartao: { diaVencimento: 12 },
      },
    ];
    const transactions = [
      {
        valor: 100,
        tipo: "SAIDA",
        data: new Date(2026, 5, 15),
        cartaoId: "card-1",
        compraParceladaId: null,
        categoriaId: null,
      },
    ];

    expect(invoiceRemainingForPeriod(invoices, transactions, period)).toBe(500);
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
    expect(invoiceEffectiveTotalForPeriod(invoices, period)).toBe(900);
    expect(invoicePaidTotalForPeriod(invoices, period)).toBe(900);
  });

  it("includes only the invoice whose due date falls in the financial period", () => {
    const periodEndingBeforeDueDay = getFinancialPeriodRange(12, new Date(2026, 6, 5));
    // Period: 12/06 – 11/07
    const juneInvoiceDueInPeriod = {
      cartaoId: "card-1",
      valorReal: 500,
      valorEsperado: 500,
      valorRealManual: false,
      status: "ABERTA",
      mes: 6,
      ano: 2026,
      cartao: { diaVencimento: 17 },
    };

    expect(invoiceIsDueInPeriod(juneInvoiceDueInPeriod, periodEndingBeforeDueDay)).toBe(true);
    expect(invoiceRemainingForPeriod([juneInvoiceDueInPeriod], [], periodEndingBeforeDueDay)).toBe(500);

    const julyInvoiceDueAfterPeriod = { ...juneInvoiceDueInPeriod, mes: 7 };
    expect(invoiceIsDueInPeriod(julyInvoiceDueAfterPeriod, periodEndingBeforeDueDay)).toBe(false);

    const juneInvoiceDueBeforePeriod = { ...juneInvoiceDueInPeriod, cartao: { diaVencimento: 5 } };
    expect(invoiceIsDueInPeriod(juneInvoiceDueBeforePeriod, periodEndingBeforeDueDay)).toBe(false);

    const julyInvoiceDueInPeriod = {
      ...juneInvoiceDueInPeriod,
      mes: 7,
      cartao: { diaVencimento: 5 },
    };
    expect(invoiceIsDueInPeriod(julyInvoiceDueInPeriod, periodEndingBeforeDueDay)).toBe(true);
    expect(invoiceRemainingForPeriod([julyInvoiceDueInPeriod], [], periodEndingBeforeDueDay)).toBe(500);
  });

  it("counts only cash/PIX installments for period totals, not card installments", () => {
    const period = getFinancialPeriodRange(12, new Date(2026, 6, 5));
    const installments = [
      {
        formaPagamento: "CARTAO",
        dataInicio: new Date(2026, 5, 12),
        parcelaInicial: 1,
        quantidadeParcelas: 12,
        valorParcela: 500,
      },
      {
        formaPagamento: "DINHEIRO",
        dataInicio: new Date(2026, 5, 12),
        parcelaInicial: 1,
        quantidadeParcelas: 12,
        valorParcela: 100,
      },
    ];

    const cashInstallmentsInPeriod = installments
      .map((installment) => ({
        ...installment,
        installmentNumber: installmentNumberForMonth(
          installment.dataInicio,
          installment.parcelaInicial,
          period.start
        ),
      }))
      .filter(
        (installment) =>
          installment.formaPagamento !== "CARTAO" &&
          installment.installmentNumber >= installment.parcelaInicial &&
          installment.installmentNumber <= installment.quantidadeParcelas
      );

    expect(cashInstallmentsInPeriod).toHaveLength(1);
    expect(cashInstallmentsInPeriod[0]?.valorParcela).toBe(100);
  });

  it("includes misc transactions on calendar day even when stored at UTC midnight", () => {
    const period = getFinancialPeriodRange(12, new Date(2026, 6, 20));
    const transactionDate = new Date("2026-07-12T00:00:00.000Z");

    expect(isCalendarDateInPeriod(transactionDate, period)).toBe(true);
  });
});

describe("computeMiscAllowance", () => {
  it("spreads remaining discretionary budget across remaining days (RN-022)", () => {
    const result = computeMiscAllowance({
      spendableIncome: 5000,
      periodOutflows: 4346.66,
      inflowTransactions: 0,
      daysRemaining: 30,
    });

    expect(result.availableForMisc).toBeCloseTo(653.34, 2);
    expect(result.miscDailyAllowance).toBeCloseTo(21.78, 2);
  });

  it("subtracts all period outflows before computing daily allowance", () => {
    const result = computeMiscAllowance({
      spendableIncome: 6000,
      periodOutflows: 1200 + 300 + 200 + 1500 + 100,
      inflowTransactions: 0,
      daysRemaining: 15,
    });

    expect(result.availableForMisc).toBe(2700);
    expect(result.miscDailyAllowance).toBe(180);
  });

  it("recalculates daily allowance after misc spend using days remaining", () => {
    const before = computeMiscAllowance({
      spendableIncome: 5000,
      periodOutflows: 4500,
      inflowTransactions: 0,
      daysRemaining: 30,
    });
    const after = computeMiscAllowance({
      spendableIncome: 5000,
      periodOutflows: 4550,
      inflowTransactions: 0,
      daysRemaining: 29,
    });

    expect(before.availableForMisc).toBe(500);
    expect(before.miscDailyAllowance).toBeCloseTo(500 / 30, 2);
    expect(after.availableForMisc).toBe(450);
    expect(after.miscDailyAllowance).toBeCloseTo(450 / 29, 2);
  });
});
