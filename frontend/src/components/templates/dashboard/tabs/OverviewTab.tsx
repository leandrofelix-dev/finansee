import { Link } from "react-router-dom";
import { Button } from "@/components/atoms/Button";
import { CashflowChart } from "@/components/organismos/dashboard/CashflowChart";
import { CategoryDonut } from "@/components/organismos/dashboard/CategoryDonut";
import { RecentTransactionsTable } from "@/components/organismos/dashboard/RecentTransactionsTable";
import { ReserveEvolutionChart } from "@/components/organismos/dashboard/ReserveEvolutionChart";
import { TablePagination } from "@/components/moleculas/TablePagination";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import { transactionSortComparators } from "@/lib/crud-table-sort";
import { useSortedPagination } from "@/lib/table-sort";
import type {
  Advice,
  DashboardTab as Tab,
  Movimentacao as Transaction,
} from "@/types/domain";
import styles from "@/components/templates/FinanceDashboard.module.css";

export function OverviewTab({
  advice,
  transactions,
  onEdit,
}: {
  advice: Advice | null;
  transactions: Transaction[];
  onEdit: (resource: Tab, item: unknown) => void;
}) {
  const transactionsPagination = useSortedPagination(transactions, transactionSortComparators, {
    resetKey: "overview-transactions",
    screenKey: "overview-transactions",
  });

  return (
    <div className={styles.overviewStack}>
      <section className={dashboardStyles.bottomRow}>
        <article className={dashboardStyles.card} id="reserve-evolution-section">
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Evolução da reserva</h2>
            <span className={dashboardStyles.cardMeta}>Últimos 12 meses</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <ReserveEvolutionChart data={advice?.evolucaoReserva?.pontos ?? []} />
            <div className="mt-3 flex justify-end">
              <Button render={<Link to="/patrimony" />} size="sm" variant="secondary">
                Gerenciar aportes
              </Button>
            </div>
          </div>
        </article>
      </section>

      <section className={dashboardStyles.middleRow}>
        <article className={dashboardStyles.card} id="cashflow-section">
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Fluxo de caixa</h2>
            <span className={dashboardStyles.cardMeta}>Últimos 12 meses</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <CashflowChart data={advice?.fluxoMensal ?? []} />
          </div>
        </article>
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Gastos por categoria</h2>
            <span className={dashboardStyles.cardMeta}>Mês atual</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <CategoryDonut categories={advice?.alocacoesCategorias ?? []} />
          </div>
        </article>
      </section>

      <section className={dashboardStyles.bottomRow}>
        <article className={dashboardStyles.card}>
          <div className={dashboardStyles.cardHeader}>
            <h2 className={dashboardStyles.cardTitle}>Transações recentes</h2>
            <span className={dashboardStyles.cardMeta}>Compras e entradas</span>
          </div>
          <div className={dashboardStyles.cardBody}>
            <RecentTransactionsTable
              onEdit={(item) => onEdit("transactions", item)}
              sort={transactionsPagination.sort}
              transactions={transactionsPagination.pageItems}
            />
            <TablePagination
              onPageChange={transactionsPagination.setPage}
              onPageSizeChange={transactionsPagination.setPageSize}
              page={transactionsPagination.page}
              pageSize={transactionsPagination.pageSize}
              totalItems={transactionsPagination.totalItems}
              totalPages={transactionsPagination.totalPages}
            />
          </div>
        </article>
      </section>
    </div>
  );
}
