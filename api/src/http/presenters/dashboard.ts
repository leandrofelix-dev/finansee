import type { CategoryAllocation } from "../../domain/finance/index.js";
import { toDateKeyFromLocal, type MonthlyCashflowPoint } from "../../domain/finance/finance.js";
import type { WorkflowStep } from "../../domain/finance/workflow.js";
import type { InvestmentPositionSummary, PatrimonyTotals } from "../../domain/patrimony/patrimony.js";
import type { ReserveEvolutionPoint } from "../../domain/patrimony/patrimony-movements.js";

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
  outflowToDate: number;
  outflowsToDate: number;
  balanceNow: number;
  projectedMonthEnd: number;
  availableForMisc: number;
  miscDailyAllowance: number;
  miscSpentToDate: number;
  periodOutflows: number;
  healthyDailySpend: number;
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
  investmentPositions: InvestmentPositionSummary[] = []
) {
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
    },
    gastoDiarioSaudavel: snapshot.healthyDailySpend,
    passosFluxo: snapshot.workflowSteps.map(mapPassoFluxo),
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
