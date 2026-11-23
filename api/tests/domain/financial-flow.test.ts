import { describe, expect, it } from "vitest";
import {
  cashInstallmentPaidViaPagamentoToDate,
  computeOutflowsToDate,
} from "../../src/domain/finance/finance.js";
import {
  formatPeriodLabel,
  getFinancialPeriodRange,
  getPeriodPaymentKey,
  countDaysInPeriod,
} from "../../src/domain/finance/financial-period.js";
import { computeInvoiceExpectedAmount, invoiceEffectiveAmount } from "../../src/domain/invoice/index.js";

describe("computeOutflowsToDate", () => {
  const period = getFinancialPeriodRange(1, new Date(2026, 5, 15));
  const today = new Date(2026, 5, 15);

  it("includes fixed expenses paid in the period", () => {
    expect(
      computeOutflowsToDate({
        outflowToDate: 0,
        fixedPaid: 350,
        installments: [],
        transactions: [],
        period,
        today,
      })
    ).toBe(350);
  });

  it("includes cash installment parcel payments marked as paid in the period", () => {
    const installments = [
      {
        id: "inst-1",
        formaPagamento: "DINHEIRO",
        dataInicio: new Date(2026, 5, 5),
        parcelaInicial: 1,
        valorParcela: 120,
        pagamentos: [{ numeroParcela: 1, pago: true }],
      },
    ];

    expect(
      computeOutflowsToDate({
        outflowToDate: 0,
        fixedPaid: 0,
        installments,
        transactions: [],
        period,
        today,
      })
    ).toBe(120);
  });

  it("avoids double counting when a cash installment already has a linked transaction", () => {
    const installments = [
      {
        id: "inst-1",
        formaPagamento: "DINHEIRO",
        dataInicio: new Date(2026, 4, 10),
        parcelaInicial: 1,
        valorParcela: 120,
        pagamentos: [{ numeroParcela: 1, pago: true }],
      },
    ];
    const transactions = [
      {
        valor: 120,
        tipo: "SAIDA",
        data: new Date(2026, 4, 10),
        cartaoId: null,
        compraParceladaId: "inst-1",
        categoriaId: "cat-1",
      },
    ];

    expect(
      computeOutflowsToDate({
        outflowToDate: 120,
        fixedPaid: 0,
        installments,
        transactions,
        period,
        today,
      })
    ).toBe(120);
    expect(
      cashInstallmentPaidViaPagamentoToDate(installments, transactions, period, today)
    ).toBe(0);
  });
});

describe("getFinancialPeriodRange", () => {
  it("uses start day crossing months", () => {
    const period = getFinancialPeriodRange(5, new Date(2026, 5, 20));
    expect(period.start.getDate()).toBe(5);
    expect(period.start.getMonth()).toBe(5);
    expect(period.end.getDate()).toBe(4);
    expect(period.end.getMonth()).toBe(6);
  });

  it("clamps day 31 on short months", () => {
    const period = getFinancialPeriodRange(31, new Date(2026, 1, 15));
    expect(period.start.getDate()).toBe(31);
    expect(period.start.getMonth()).toBe(0);
    expect(period.end.getDate()).toBe(27);
    expect(period.end.getMonth()).toBe(1);
  });

  it("formats period label", () => {
    const period = getFinancialPeriodRange(5, new Date(2026, 5, 20));
    expect(formatPeriodLabel(period)).toMatch(/05\/06/);
    expect(getPeriodPaymentKey(period)).toEqual({ month: 6, year: 2026 });
  });

  it("counts inclusive days in a financial period", () => {
    const period = getFinancialPeriodRange(1, new Date(2026, 5, 15));
    expect(countDaysInPeriod(period)).toBe(30);
  });
});

describe("computeInvoiceExpectedAmount", () => {
  it("sums card installments due in billing month", () => {
    const amount = computeInvoiceExpectedAmount("card-1", 6, 2026, 15, [
      {
        id: "i1",
        cartaoId: "card-1",
        formaPagamento: "CARTAO",
        dataInicio: new Date(2026, 4, 10),
        parcelaInicial: 1,
        quantidadeParcelas: 6,
        valorParcela: 200,
      },
      {
        id: "i2",
        cartaoId: "card-1",
        formaPagamento: "DINHEIRO",
        dataInicio: new Date(2026, 4, 10),
        parcelaInicial: 1,
        quantidadeParcelas: 3,
        valorParcela: 100,
      },
    ]);

    expect(amount).toBe(200);
  });

  it("adds card purchases on or before the closing day to that month", () => {
    const amount = computeInvoiceExpectedAmount("card-1", 11, 2026, 9, [], [
      {
        cartaoId: "card-1",
        tipo: "SAIDA",
        data: new Date(2026, 10, 9),
        valor: 40,
        compraParceladaId: null,
      },
      {
        cartaoId: "card-1",
        tipo: "SAIDA",
        data: new Date(2026, 10, 16),
        valor: 80,
        compraParceladaId: null,
      },
    ]);

    expect(amount).toBe(40);
  });

  it("moves a card purchase after the closing day to the next invoice", () => {
    const charges = [
      {
        cartaoId: "card-1",
        tipo: "SAIDA",
        data: new Date(2026, 10, 16),
        valor: 80,
        compraParceladaId: null,
      },
      {
        cartaoId: "card-1",
        tipo: "ENTRADA",
        data: new Date(2026, 10, 16),
        valor: 20,
        compraParceladaId: null,
      },
      {
        cartaoId: "card-2",
        tipo: "SAIDA",
        data: new Date(2026, 10, 16),
        valor: 30,
        compraParceladaId: null,
      },
      {
        cartaoId: "card-1",
        tipo: "SAIDA",
        data: new Date(2026, 10, 4),
        valor: 15,
        compraParceladaId: "installment-1",
      },
    ];

    expect(computeInvoiceExpectedAmount("card-1", 12, 2026, 9, [], charges)).toBe(80);
    expect(computeInvoiceExpectedAmount("card-1", 11, 2026, 9, [], charges)).toBe(0);
  });
});

describe("invoiceEffectiveAmount", () => {
  it("prefers real amount when overridden", () => {
    expect(
      invoiceEffectiveAmount({
        valorReal: 900,
        valorEsperado: 1200,
        valorRealManual: true,
      })
    ).toBe(900);
  });

  it("falls back to expected amount", () => {
    expect(
      invoiceEffectiveAmount({
        valorReal: 0,
        valorEsperado: 1200,
        valorRealManual: false,
      })
    ).toBe(1200);
  });
});
