import type { CategoryAllocation } from "../../domain/finance/index.js";
import { toDateKeyFromLocal, type MonthlyCashflowPoint } from "../../domain/finance/finance.js";
import type { WorkflowStep } from "../../domain/finance/workflow.js";
import type { InvestmentPositionSummary, PatrimonyTotals } from "../../domain/patrimony/patrimony.js";
import type { ReserveEvolutionPoint } from "../../domain/patrimony/patrimony-movements.js";
import {
  allocatePlannedAporte,
  computeEmergencyReserveTarget,
  DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT,
  DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS,
  plannedMonthlyAportesTotal,
} from "../../domain/user/preferences.js";

type FinancialSnapshot = {
  month: { start: Date; end: Date };
  period: { start: Date; end: Date };
  periodLabel: string;
  financialPeriodStartDay: number;
  daysRemaining: number;
  periodDays: number;
  spendableIncome: number;
  incomeToDate: number;
  fixedProjected: number;
  fixedPaid: number;
  fixedRemaining: number;
  installmentProjected: number;
  remainingInstallment: number;
  debtProjected: number;
  invoiceProjected: number;
  invoicePeriodTotal?: number;
  outflowToDate: number;
  outflowsToDate: number;
  balanceNow: number;
  projectedMonthEnd: number;
  availableForMisc: number;
  miscDailyAllowance: number;
  miscSpentToDate: number;
  periodOutflows: number;
  healthyDailySpend: number;
  emergencyReserveAmount?: number;
  plannedReserveContribution?: number;
  plannedInvestmentContribution?: number;
  workflowSteps: WorkflowStep[];
  categoryAllocations: CategoryAllocation[];
  monthlyDebts: unknown[];
  invoices: unknown[];
  transactions: Array<{ compraParceladaId: string | null }>;
};

function mapAlocacaoCategoria(category: CategoryAllocation) {
  return {
    id: category.id,
    nome: category.name,
    cor: category.color,
    meta: category.target,
    gasto: category.spent,
    comprometido: category.committed,
    restante: category.remaining,
    limiteDiario: category.dailyAllowance,
    uso: category.usage,
  };
}

function mapPassoFluxo(step: WorkflowStep) {
  return {
    id: step.id,
    rotulo: step.label,
    concluido: step.done,
    dica: step.hint,
    valor: step.amount,
  };
}

function mapFluxoMensal(point: MonthlyCashflowPoint) {
  return {
    mes: point.month,
    entrada: point.income,
    saida: point.expense,
  };
}

function mapEvolucaoReserva(point: ReserveEvolutionPoint) {
  return {
    data: point.data,
    mes: point.mes,
    saldo: point.saldo,
    label: point.label,
    variacao: point.variacao,
  };
}

type ReserveTargetBasis = Pick<
  FinancialSnapshot,
  | "fixedProjected"
  | "emergencyReserveAmount"
  | "installmentProjected"
  | "debtProjected"
  | "invoicePeriodTotal"
  | "invoiceProjected"
>;

export function presentDashboard(
  snapshot: FinancialSnapshot,
  monthlyCashflow: MonthlyCashflowPoint[],
  patrimonyTotals: PatrimonyTotals = {
    reservaEmergencia: 0,
    outrosInvestimentos: 0,
    totalPatrimonio: 0,
  },
  reserveEvolution: { saldoAtual: number; pontos: ReserveEvolutionPoint[] } = {
    saldoAtual: 0,
    pontos: [],
  },
  investmentPositions: InvestmentPositionSummary[] = [],
  emergencyReserveTargetMonths = DEFAULT_EMERGENCY_RESERVE_TARGET_MONTHS,
  emergencyReserveMarginPercent = DEFAULT_EMERGENCY_RESERVE_MARGIN_PERCENT,
  /** When viewing another period, pass the live period so meta stays non-projected vs as-of balance. */
  reserveTargetBasis?: ReserveTargetBasis | null
) {
  const targetBasis = reserveTargetBasis ?? snapshot;
  const { essentialFixed, monthlyBaseline, targetAmount } = computeEmergencyReserveTarget({
    fixedProjected: targetBasis.fixedProjected,
    emergencyReserveContribution: targetBasis.emergencyReserveAmount ?? 0,
    installmentProjected: targetBasis.installmentProjected,
    debtProjected: targetBasis.debtProjected,
    invoiceProjected: targetBasis.invoicePeriodTotal ?? targetBasis.invoiceProjected,
    months: emergencyReserveTargetMonths,
    marginPercent: emergencyReserveMarginPercent,
  });
  const currentAmount = patrimonyTotals.reservaEmergencia;
  const progress =
    targetAmount > 0 ? Math.min(1, currentAmount / targetAmount) : currentAmount > 0 ? 1 : 0;
  const remaining = Math.max(0, targetAmount - currentAmount);
  const allocation = allocatePlannedAporte({
    monthlyTotal: plannedMonthlyAportesTotal({
      plannedMonthlyContribution: snapshot.plannedInvestmentContribution,
      plannedReserveContribution: snapshot.plannedReserveContribution,
    }),
    currentReserve: currentAmount,
    reserveTarget: targetAmount,
  });
  const taggedReserve = snapshot.emergencyReserveAmount ?? 0;

  return {
    mes: {
      inicio: snapshot.month.start.toISOString(),
      fim: snapshot.month.end.toISOString(),
    },
    periodo: {
      inicio: toDateKeyFromLocal(snapshot.period.start),
      fim: toDateKeyFromLocal(snapshot.period.end),
      rotulo: snapshot.periodLabel,
      diaInicio: snapshot.financialPeriodStartDay,
    },
    diasRestantes: snapshot.daysRemaining,
    diasPeriodo: snapshot.periodDays,
    totais: {
      rendaDisponivel: snapshot.spendableIncome,
      rendaAteHoje: snapshot.incomeToDate,
      rendasRestantes:
        snapshot.projectedMonthEnd -
        snapshot.balanceNow +
        snapshot.fixedRemaining +
        snapshot.remainingInstallment +
        snapshot.debtProjected +
        snapshot.invoiceProjected,
      fixosProjetados: snapshot.fixedProjected,
      fixosPagos: snapshot.fixedPaid,
      fixosRestantes: snapshot.fixedRemaining,
      parcelamentosProjetados: snapshot.installmentProjected,
      parcelamentoRestante: snapshot.remainingInstallment,
      dividasProjetadas: snapshot.debtProjected,
      faturasProjetadas: snapshot.invoiceProjected,
      saidasAteHoje: snapshot.outflowsToDate,
      saidasPeriodo: snapshot.periodOutflows,
      saldoAtual: snapshot.balanceNow,
      saldoFimMes: snapshot.projectedMonthEnd,
      disponivelDiversos: snapshot.availableForMisc,
      limiteDiarioDiversos: snapshot.miscDailyAllowance,
      diversosGastosAteHoje: snapshot.miscSpentToDate,
      reservaEmergencia: patrimonyTotals.reservaEmergencia,
      outrosInvestimentos: patrimonyTotals.outrosInvestimentos,
      totalPatrimonio: patrimonyTotals.totalPatrimonio,
      metaReservaMeses: emergencyReserveTargetMonths,
      metaReservaMargemPercent: emergencyReserveMarginPercent,
      metaReservaBaseMensal: monthlyBaseline,
      metaReservaFixosEssenciais: essentialFixed,
      metaReservaValor: targetAmount,
      metaReservaProgresso: progress,
      metaReservaFaltante: remaining,
      aporteMensalReserva: allocation.toReserve,
      aporteMensalInvestimentos: allocation.toInvestments,
      mesesAteReservaCompleta: allocation.monthsUntilComplete,
    },
    gastoDiarioSaudavel: snapshot.healthyDailySpend,
    passosFluxo: snapshot.workflowSteps.map((step) => {
      if (step.id !== "reserve" || taggedReserve > 0) {
        return mapPassoFluxo(step);
      }

      if (allocation.complete) {
        return {
          id: "reserve",
          rotulo: "Reserva de emergência",
          concluido: true,
          dica: "Reserva completa. Aportes vão para investimentos.",
          valor: 0,
        };
      }

      if (allocation.toReserve > 0) {
        return {
          id: "reserve",
          rotulo: "Reserva de emergência",
          concluido: true,
          dica: "Aporte mensal planejado até completar a reserva",
          valor: allocation.toReserve,
        };
      }

      return mapPassoFluxo(step);
    }),
    alocacoesCategorias: snapshot.categoryAllocations.map(mapAlocacaoCategoria),
    dividasMes: snapshot.monthlyDebts,
    faturas: snapshot.invoices,
    movimentacoesRecentes: snapshot.transactions
      .filter((transaction) => !transaction.compraParceladaId)
      .slice(0, 8),
    fluxoMensal: monthlyCashflow.map(mapFluxoMensal),
    evolucaoReserva: {
      saldoAtual: reserveEvolution.saldoAtual,
      pontos: reserveEvolution.pontos.map(mapEvolucaoReserva),
    },
    investimentos: investmentPositions.map((position) => ({
      id: position.id,
      descricao: position.descricao,
      valor: position.valor,
    })),
  };
}
