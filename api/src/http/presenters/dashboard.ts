import type { CategoryAllocation } from "../../domain/finance/index.js";
import type { MonthlyCashflowPoint } from "../../domain/finance/finance.js";
import type { WorkflowStep } from "../../domain/finance/workflow.js";

type FinancialSnapshot = {
  month: { start: Date; end: Date };
  period: { start: Date; end: Date };
  periodLabel: string;
  financialPeriodStartDay: number;
  daysRemaining: number;
  spendableIncome: number;
  incomeToDate: number;
  fixedProjected: number;
  installmentProjected: number;
  remainingInstallment: number;
  debtProjected: number;
  invoiceProjected: number;
  outflowToDate: number;
  balanceNow: number;
  projectedMonthEnd: number;
  availableForMisc: number;
  miscDailyAllowance: number;
  miscSpentToDate: number;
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

export function presentDashboard(snapshot: FinancialSnapshot, monthlyCashflow: MonthlyCashflowPoint[]) {
  return {
    mes: {
      inicio: snapshot.month.start.toISOString(),
      fim: snapshot.month.end.toISOString(),
    },
    periodo: {
      inicio: snapshot.period.start.toISOString(),
      fim: snapshot.period.end.toISOString(),
      rotulo: snapshot.periodLabel,
      diaInicio: snapshot.financialPeriodStartDay,
    },
    diasRestantes: snapshot.daysRemaining,
    totais: {
      rendaDisponivel: snapshot.spendableIncome,
      rendaAteHoje: snapshot.incomeToDate,
      fixosProjetados: snapshot.fixedProjected,
      parcelamentosProjetados: snapshot.installmentProjected,
      parcelamentoRestante: snapshot.remainingInstallment,
      dividasProjetadas: snapshot.debtProjected,
      faturasProjetadas: snapshot.invoiceProjected,
      saidasAteHoje: snapshot.outflowToDate,
      saldoAtual: snapshot.balanceNow,
      saldoFimMes: snapshot.projectedMonthEnd,
      disponivelDiversos: snapshot.availableForMisc,
      limiteDiarioDiversos: snapshot.miscDailyAllowance,
      diversosGastosAteHoje: snapshot.miscSpentToDate,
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
  };
}
