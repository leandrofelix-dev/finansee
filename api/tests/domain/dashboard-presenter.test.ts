import { describe, expect, it } from "vitest";
import { presentDashboard } from "../../src/http/presenters/dashboard.js";

describe("presentDashboard", () => {
  // Datas em calendário local (não ISO UTC) — toDateKeyFromLocal usa getFullYear/Month/Date
  const snapshot = {
    month: { start: new Date(2026, 5, 1), end: new Date(2026, 5, 30) },
    period: { start: new Date(2026, 5, 1), end: new Date(2026, 5, 30) },
    periodLabel: "Jun/2026",
    financialPeriodStartDay: 1,
    daysRemaining: 10,
    periodDays: 30,
    spendableIncome: 8000,
    incomeToDate: 8000,
    fixedProjected: 2000,
    fixedPaid: 2000,
    fixedRemaining: 0,
    installmentProjected: 500,
    remainingInstallment: 300,
    debtProjected: 0,
    invoiceProjected: 1500,
    outflowToDate: 1000,
    outflowsToDate: 1000,
    balanceNow: 7000,
    projectedMonthEnd: 4000,
    availableForMisc: 1500,
    miscDailyAllowance: 100,
    miscSpentToDate: 200,
    periodOutflows: 4300,
    healthyDailySpend: 80,
    workflowSteps: [
      { id: "income", label: "Receita do período", done: true, hint: "Receita registrada", amount: 8000 },
    ],
    categoryAllocations: [
      {
        id: "cat-1",
        name: "Alimentação",
        color: "#10b981",
        target: 900,
        spent: 300,
        committed: 100,
        remaining: 500,
        dailyAllowance: 25,
        usage: 0.33,
      },
    ],
    monthlyDebts: [],
    invoices: [],
    transactions: [
      { compraParceladaId: null, descricao: "Mercado" },
      { compraParceladaId: "inst-1", descricao: "Parcela" },
    ],
  };

  it("maps snapshot to dashboard DTO", () => {
    const result = presentDashboard(snapshot, [{ month: "2026-06", income: 8000, expense: 4000 }], {
      reservaEmergencia: 5000,
      outrosInvestimentos: 10000,
      totalPatrimonio: 15000,
    });

    expect(result.periodo.rotulo).toBe("Jun/2026");
    expect(result.periodo.inicio).toBe("2026-06-01");
    expect(result.periodo.fim).toBe("2026-06-30");
    expect(result.totais.rendaDisponivel).toBe(8000);
    expect(result.totais.saidasPeriodo).toBe(4300);
    expect(result.totais.rendasRestantes).toBe(-1200);
    expect(result.totais.fixosPagos).toBe(2000);
    expect(result.totais.faturasProjetadas).toBe(1500);
    expect(result.totais.totalPatrimonio).toBe(15000);
    expect(result.totais.metaReservaMeses).toBe(3);
    expect(result.totais.metaReservaMargemPercent).toBe(20);
    expect(result.totais.metaReservaFixosEssenciais).toBe(4000);
    expect(result.totais.metaReservaBaseMensal).toBe(4800);
    expect(result.totais.metaReservaValor).toBe(14400);
    expect(result.totais.metaReservaProgresso).toBeCloseTo(5000 / 14400);
    expect(result.totais.metaReservaFaltante).toBe(9400);
    expect(result.totais.aporteMensalReserva).toBe(0);
    expect(result.totais.aporteMensalInvestimentos).toBe(0);
    expect(result.alocacoesCategorias[0].nome).toBe("Alimentação");
    expect(result.passosFluxo[0].rotulo).toBe("Receita do período");
    expect(result.fluxoMensal[0]).toEqual({ mes: "2026-06", entrada: 8000, saida: 4000 });
    expect(result.evolucaoReserva).toEqual({ saldoAtual: 0, pontos: [] });
  });

  it("filters installment-linked transactions from recent list", () => {
    const result = presentDashboard(snapshot, []);

    expect(result.movimentacoesRecentes).toHaveLength(1);
    expect(result.movimentacoesRecentes[0].descricao).toBe("Mercado");
  });

  it("routes the planned monthly amount to the reserve until the target is met", () => {
    const result = presentDashboard(
      {
        ...snapshot,
        plannedReserveContribution: 400,
        plannedInvestmentContribution: 1_500,
        workflowSteps: [
          {
            id: "reserve",
            label: "Reserva de emergência",
            done: true,
            hint: "Cadastre o aporte mensal em Reserva & investimentos",
            amount: 0,
          },
        ],
      },
      [],
      {
        reservaEmergencia: 5000,
        outrosInvestimentos: 10000,
        totalPatrimonio: 15000,
      }
    );

    expect(result.totais.aporteMensalReserva).toBe(1_900);
    expect(result.totais.aporteMensalInvestimentos).toBe(0);
    expect(result.totais.mesesAteReservaCompleta).toBe(5);
    expect(result.passosFluxo[0]).toMatchObject({
      id: "reserve",
      dica: "Aporte mensal planejado até completar a reserva",
      valor: 1_900,
    });
  });

  it("uses reserveTargetBasis for meta while progress follows as-of balance", () => {
    const result = presentDashboard(
      {
        ...snapshot,
        fixedProjected: 5000,
        installmentProjected: 2000,
        debtProjected: 1000,
        invoiceProjected: 3000,
        invoicePeriodTotal: 3000,
      },
      [],
      {
        reservaEmergencia: 8000,
        outrosInvestimentos: 0,
        totalPatrimonio: 8000,
      },
      undefined,
      undefined,
      6,
      20,
      {
        fixedProjected: 2000,
        emergencyReserveAmount: 0,
        installmentProjected: 500,
        debtProjected: 0,
        invoiceProjected: 1500,
        invoicePeriodTotal: 1500,
      }
    );

    // Meta from live basis: (2000+500+1500)*1.2*6 = 28800
    expect(result.totais.metaReservaValor).toBe(28_800);
    expect(result.totais.metaReservaFixosEssenciais).toBe(4000);
    expect(result.totais.metaReservaProgresso).toBeCloseTo(8000 / 28_800);
    expect(result.totais.metaReservaFaltante).toBe(20_800);
  });
});
