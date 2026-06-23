import { Link as RouterLink } from "react-router-dom";
import { CashflowChart } from "@/components/organismos/dashboard/CashflowChart";
import { CategoryDonut } from "@/components/organismos/dashboard/CategoryDonut";
import { RecentTransactionsTable } from "@/components/organismos/dashboard/RecentTransactionsTable";
import { TablePagination } from "@/components/moleculas/TablePagination";
import { formatCurrency } from "@/components/moleculas/TableColumns";
import {
  InstallmentsTable,
  InvoicesTable,
} from "@/components/templates/dashboard/tables/installment-invoice-tables";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import {
  installmentSortComparators,
  invoiceSortComparators,
  transactionSortComparators,
} from "@/lib/crud-table-sort";
import { summarizeInstallments } from "@/lib/installment-progress";
import { useSortedPagination } from "@/lib/table-sort";
import type {
  Advice,
  CollectionLinksState,
  CompraParcelada as Installment,
  DashboardTab as Tab,
  Fatura as Invoice,
  Movimentacao as Transaction,
} from "@/types/domain";
import styles from "@/components/templates/FinanceDashboard.module.css";

export function OverviewTab({
  advice,
  invoices,
  installments,
  installmentPaymentAvailable,
  transactions,
  collectionLinks,
  onEdit,
  onInstallmentParcelPayment,
  onInvoicePaymentChange,
  onInvoicePaymentStatus,
}: {
  advice: Advice | null;
  invoices: Invoice[];
  installments: Installment[];
  installmentPaymentAvailable: boolean;
  transactions: Transaction[];
  collectionLinks: CollectionLinksState;
  onEdit: (resource: Tab, item: unknown) => void;
  onInstallmentParcelPayment: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
  onInvoicePaymentChange: (invoiceId: string, isPaid: boolean) => void;
  onInvoicePaymentStatus: (invoice: Invoice, isPaid: boolean) => void;
}) {
  const transactionsPagination = useSortedPagination(transactions, transactionSortComparators, {
    resetKey: "overview-transactions",
    screenKey: "overview-transactions",
  });
  const invoicesPagination = useSortedPagination(invoices, invoiceSortComparators, {
    resetKey: "overview-invoices",
    screenKey: "overview-invoices",
  });
  const installmentsPagination = useSortedPagination(installments, installmentSortComparators, {
    resetKey: "overview-installments",
    screenKey: "overview-installments",
  });

  return (
    <div className={styles.overviewStack}>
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

      <section className={dashboardStyles.secondaryRow}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Metas por categoria</h2>
            <span className={styles.panelMeta}>limite e gasto diário</span>
          </div>
          <div className={styles.panelBody}>
            {advice?.alocacoesCategorias.length ? (
              advice.alocacoesCategorias.map((category) => (
                <div className={styles.categoryRow} key={category.id}>
                  <div className={styles.categoryTop}>
                    <strong>{category.nome}</strong>
                    <span>{category.restante === null ? "sem meta" : formatCurrency(category.restante)}</span>
                  </div>
                  <div className={styles.bar}>
                    <div className={styles.barFill} style={{ width: `${category.uso}%`, background: category.cor }} />
                  </div>
                  <div className={styles.categoryHint}>
                    gasto: {formatCurrency(category.gasto)} · meta:{" "}
                    {category.meta > 0 ? formatCurrency(category.meta) : "sem meta"} · por dia:{" "}
                    {category.limiteDiario === null ? "sem meta" : formatCurrency(category.limiteDiario)}
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.empty}>Cadastre categorias para ver limites e aconselhamento.</div>
            )}
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Faturas (cartões)</h2>
            <span className={styles.panelMeta}>fechamento e vencimento</span>
          </div>
          <div className={styles.panelBody}>
            <InvoicesTable
              collectionLinks={collectionLinks.invoices}
              compact
              invoices={invoicesPagination.pageItems}
              onEdit={(item) => onEdit("invoices", item)}
              onPaymentChange={onInvoicePaymentStatus}
              sort={invoicesPagination.sort}
            />
            <TablePagination
              onPageChange={invoicesPagination.setPage}
              onPageSizeChange={invoicesPagination.setPageSize}
              page={invoicesPagination.page}
              pageSize={invoicesPagination.pageSize}
              totalItems={invoicesPagination.totalItems}
              totalPages={invoicesPagination.totalPages}
            />
          </div>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>Parcelamentos</h2>
            <RouterLink className={styles.installmentsTimelineLink} to="/installments/timeline">
              Ver timeline
            </RouterLink>
          </div>
          <div className={styles.panelBody}>
            <InstallmentsTable
              collectionLinks={collectionLinks.installments}
              compact
              installmentPaymentAvailable={installmentPaymentAvailable}
              installments={installmentsPagination.pageItems}
              onEdit={(item) => onEdit("installments", item)}
              onInvoicePaymentChange={onInvoicePaymentChange}
              onParcelPaymentChange={onInstallmentParcelPayment}
              sort={installmentsPagination.sort}
              summary={summarizeInstallments(installments, advice?.periodo ?? null)}
            />
            <TablePagination
              onPageChange={installmentsPagination.setPage}
              onPageSizeChange={installmentsPagination.setPageSize}
              page={installmentsPagination.page}
              pageSize={installmentsPagination.pageSize}
              totalItems={installmentsPagination.totalItems}
              totalPages={installmentsPagination.totalPages}
            />
          </div>
        </section>
      </section>
    </div>
  );
}
