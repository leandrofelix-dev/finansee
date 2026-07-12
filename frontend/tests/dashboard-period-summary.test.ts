import { describe, expect, it } from "vitest";

import { buildPeriodIncomeReceipts, periodRangeFromAdvice } from "@/lib/income-receipts";
import { computePeriodMetricTotals } from "@/lib/period-metrics";
import {
  buildPeriodOutflowReceipts,
  groupPeriodOutflowReceipts,
  totalOutflowsForPeriod,
} from "@/lib/period-outflows";
import type { CompraParcelada, DespesaFixa, Divida, Entrada, Fatura, Movimentacao } from "@/types/domain";

const periodAdvice = {
  inicio: "2026-07-12",
  fim: "2026-08-11",
  rotulo: "12/07 – 11/08",
};

const category = { id: "cat-1", nome: "Moradia", cor: "#000", icone: "home" };

const fixedExpenses: DespesaFixa[] = [
  {
    id: "fix-rent",
    descricao: "Aluguel",
    valor: 1500,
    margemVariacao: 0,
    diaVencimento: 12,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 12,
    mesRecorrencia: null,
    categoriaId: category.id,
    categoria: category,
    dataInicio: "2024-01-12",
    dataFim: null,
    ativo: true,
    pagamentos: [{ id: "pay-1", mes: 7, ano: 2026, pago: true }],
  },
  {
    id: "fix-spotify",
    descricao: "Spotify",
    valor: 40.9,
    margemVariacao: 0,
    diaVencimento: 12,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 12,
    mesRecorrencia: null,
    categoriaId: category.id,
    categoria: category,
    dataInicio: "2024-01-12",
    dataFim: null,
    ativo: true,
    pagamentos: [{ id: "pay-2", mes: 7, ano: 2026, pago: false }],
  },
];

const installments: CompraParcelada[] = [
  {
    id: "inst-1",
    descricao: "Teclado",
    valorTotal: 500,
    quantidadeParcelas: 10,
    parcelaInicial: 1,
    valorParcela: 50,
    dataInicio: "2026-07-12",
    formaPagamento: "DINHEIRO",
    categoriaId: category.id,
    categoria: category,
    parcelas: [
      { numero: 1, mes: 7, ano: 2026, pago: false },
      { numero: 2, mes: 8, ano: 2026, pago: false },
    ],
  },
];

const debts: Divida[] = [
  {
    id: "debt-1",
    descricao: "Empréstimo",
    valor: 200,
    recorrente: false,
    data: "2026-07-20",
    pago: false,
  },
];

const invoices: Fatura[] = [
  {
    id: "inv-paid",
    cartaoId: "card-1",
    mes: 7,
    ano: 2026,
    valorReal: 746.25,
    valorEsperado: 700,
    valorRealManual: true,
    status: "PAGA",
    cartao: {
      id: "card-1",
      nome: "Mercado Pago",
      limite: 5000,
      diaFechamento: 11,
      diaVencimento: 16,
      cor: "#00bcd4",
    },
  },
  {
    id: "inv-open-next",
    cartaoId: "card-2",
    mes: 8,
    ano: 2026,
    valorReal: 339.28,
    valorEsperado: 339.28,
    valorRealManual: false,
    status: "ABERTA",
    cartao: {
      id: "card-2",
      nome: "Picpay",
      limite: 3000,
      diaFechamento: 9,
      diaVencimento: 15,
      cor: "#21c25e",
    },
  },
];

const incomes: Entrada[] = [
  {
    id: "inc-1",
    descricao: "Salário",
    valor: 5000,
    recorrente: true,
    tipoRecorrencia: "MENSAL",
    diaRecorrencia: 12,
    data: "2024-01-12",
  },
];

const transactions: Movimentacao[] = [
  {
    id: "tx-1",
    descricao: "Farmácia",
    valor: 80,
    tipo: "SAIDA",
    data: "2026-07-18",
  },
];

describe("dashboard period summary (single source of truth)", () => {
  const range = periodRangeFromAdvice(periodAdvice)!;

  const expenseReceipts = buildPeriodOutflowReceipts({
    fixedExpenses,
    installments,
    debts,
    invoices,
    transactions,
    period: range,
    periodo: periodAdvice,
  });

  const incomeReceipts = buildPeriodIncomeReceipts(incomes, range);
  const metrics = computePeriodMetricTotals({
    incomeReceipts,
    expenseReceipts,
    daysRemaining: 18,
  });

  it("includes paid invoices and paid/unpaid fixed expenses in outflows", () => {
    const byKind = Object.fromEntries(
      groupPeriodOutflowReceipts(expenseReceipts).map((section) => [section.kind, section])
    );

    expect(byKind.fixo?.receipts).toHaveLength(2);
    expect(byKind.fixo?.receipts.find((item) => item.description === "Aluguel")?.paid).toBe(true);
    expect(byKind.fixo?.receipts.find((item) => item.description === "Spotify")?.paid).toBe(false);

    expect(byKind.fatura?.receipts).toHaveLength(1);
    expect(byKind.fatura?.receipts[0]).toMatchObject({
      description: "Mercado Pago",
      paid: true,
      amount: 746.25,
    });

    expect(expenseReceipts.find((item) => item.description === "Picpay")).toBeUndefined();
  });

  it("marks cash installment and debt payment status", () => {
    expect(expenseReceipts.find((item) => item.kind === "parcela")).toMatchObject({
      paid: false,
      amount: 50,
      detailLabel: "Parcela 1/10",
    });
    expect(expenseReceipts.find((item) => item.kind === "divida")).toMatchObject({
      paid: false,
      amount: 200,
    });
    expect(expenseReceipts.find((item) => item.kind === "avulso")).toMatchObject({
      paid: true,
      amount: 80,
    });
  });

  it("keeps entradas, saídas, projeção and daily allowance consistent", () => {
    const expenseTotal = totalOutflowsForPeriod(expenseReceipts);
    // 1500 + 40.9 + 50 + 200 + 746.25 + 80
    expect(expenseTotal).toBeCloseTo(2617.15, 2);
    expect(metrics.expenseTotal).toBeCloseTo(expenseTotal, 2);
    expect(metrics.incomeTotal).toBe(5000);
    expect(metrics.projectedTotal).toBeCloseTo(5000 - expenseTotal, 2);
    expect(metrics.dailyAllowance).toBeCloseTo(metrics.projectedTotal / 18, 2);
    expect(metrics.projectedTotal).toBe(metrics.incomeTotal - metrics.expenseTotal);
  });
});
