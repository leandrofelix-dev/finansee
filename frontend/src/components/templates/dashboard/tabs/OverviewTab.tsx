import { ArrowLeftRight, PiggyBank, TrendingUp } from "lucide-react";
import { CashflowChart } from "@/components/organismos/dashboard/CashflowChart";
import { ExpenseCategoryPieCard } from "@/components/organismos/dashboard/ExpenseCategoryPieCard";
import { InvoiceEvolutionCard } from "@/components/organismos/dashboard/InvoiceEvolutionCard";
import { InvestmentsCompositionChart } from "@/components/organismos/dashboard/InvestmentsCompositionChart";
import { ReserveEvolutionChart } from "@/components/organismos/dashboard/ReserveEvolutionChart";
import { FilterChips } from "@/components/moleculas/FilterChips";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import { PATRIMONY_VIEWS } from "@/lib/patrimony-views";
import type {
  Advice,
  Cartao,
  Categoria,
  CompraParcelada,
  DespesaFixa,
  Divida,
  Fatura,
  Movimentacao as Transaction,
  MovimentoPatrimonial,
} from "@/types/domain";
import type { PatrimonyView } from "@/lib/patrimony-views";
import { cn } from "@/lib/utils";
import styles from "@/components/templates/FinanceDashboard.module.css";

export function OverviewTab({
  advice,
  cards,
  categories,
  debts,
  fixedExpenses,
  installments,
  invoices,
  onPatrimonyViewChange,
  patrimonyView = "reserve",
  reserveMovements = [],
  transactions,
}: {
  advice: Advice | null;
  cards: Cartao[];
  categories: Categoria[];
  debts: Divida[];
  fixedExpenses: DespesaFixa[];
  installments: CompraParcelada[];
  invoices: Fatura[];
  onPatrimonyViewChange?: (view: PatrimonyView) => void;
  patrimonyView?: PatrimonyView;
  reserveMovements?: MovimentoPatrimonial[];
  transactions: Transaction[];
}) {
  const isReserveChart = patrimonyView === "reserve";
  const cashflowMonths = advice?.fluxoMensal?.length ?? 0;
  const cashflowMeta =
    cashflowMonths >= 12
      ? "Últimos 12 meses"
      : cashflowMonths > 0
        ? `Desde o início · ${cashflowMonths} ${cashflowMonths === 1 ? "mês" : "meses"}`
        : "Sem histórico";

  return (
    <div className={styles.overviewStack}>
      <section className={dashboardStyles.bottomRow}>
        <article
          className={dashboardStyles.card}
          id={isReserveChart ? "reserve-evolution-section" : "investments-composition-section"}
        >
          <div
            className={cn(
              dashboardStyles.cardHeader,
              onPatrimonyViewChange && dashboardStyles.cardHeaderWithFilters
            )}
          >
            <div className={dashboardStyles.cardHeaderMain}>
              <DashboardSectionTitle
                as="h2"
                className={dashboardStyles.cardTitle}
                icon={isReserveChart ? PiggyBank : TrendingUp}
              >
                {isReserveChart ? "Evolução da reserva" : "Composição dos investimentos"}
              </DashboardSectionTitle>
              <span className={dashboardStyles.cardMeta}>
                {isReserveChart ? "Por movimento · últimos 12 meses" : "Por posição cadastrada"}
              </span>
            </div>
            {onPatrimonyViewChange ? (
              <FilterChips
                aria-label="Alternar visualização do patrimônio"
                className={dashboardStyles.cardHeaderFilters}
                onChange={onPatrimonyViewChange}
                options={PATRIMONY_VIEWS}
                value={patrimonyView}
              />
            ) : null}
          </div>
          <div className={dashboardStyles.cardBody}>
            {isReserveChart ? (
              <ReserveEvolutionChart data={advice?.evolucaoReserva?.pontos ?? []} />
            ) : (
              <InvestmentsCompositionChart data={advice?.investimentos ?? []} />
            )}
          </div>
        </article>
      </section>

      <section className={dashboardStyles.bottomRow}>
        <InvoiceEvolutionCard cards={cards} invoices={invoices} />
      </section>

      <section className={dashboardStyles.middleRow}>
        <article className={dashboardStyles.card} id="cashflow-section">
          <div className={dashboardStyles.cardHeader}>
            <DashboardSectionTitle as="h2" className={dashboardStyles.cardTitle} icon={ArrowLeftRight}>
              Fluxo de caixa
            </DashboardSectionTitle>
            <span className={dashboardStyles.cardMeta}>{cashflowMeta}</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <CashflowChart data={advice?.fluxoMensal ?? []} />
          </div>
        </article>
        <ExpenseCategoryPieCard
          categories={categories}
          debts={debts}
          fixedExpenses={fixedExpenses}
          installments={installments}
          invoices={invoices}
          periodo={advice?.periodo}
          plannedInvestmentContribution={advice?.totais.aporteMensalInvestimentos ?? 0}
          plannedReserveContribution={advice?.totais.aporteMensalReserva ?? 0}
          reserveMovements={reserveMovements}
          transactions={transactions}
        />
      </section>
    </div>
  );
}
