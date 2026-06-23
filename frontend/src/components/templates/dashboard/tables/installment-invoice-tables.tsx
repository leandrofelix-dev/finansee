import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { CalendarDays, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { Card as UiCard, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/atoms/table";
import { PaymentStatusSelect } from "@/components/moleculas/PaymentStatusSelect";
import { TableActions as Actions } from "@/components/moleculas/TableActions";
import {
  ActionsCell,
  CardTag,
  CategoryTag,
  ColumnHead,
  columnIcons,
  DescriptionCell,
  EmptyTableState,
  formatCurrency,
  invoiceStatusTone,
  MoneyCell,
  MonthYearCell,
  StatusCell,
  TextCell,
} from "@/components/moleculas/TableColumns";
import { formatDate, formatMonthYear } from "@/lib/format";
import { moneyAmount } from "@/lib/money";
import {
  canMarkInstallmentPayment,
  itemAllowsDelete,
  itemAllowsUpdate,
} from "@/lib/hateoas-helpers";
import { getInstallmentParcels, getInstallmentProgress } from "@/lib/installment-progress";
import { hrefForInvoice } from "@/lib/navigation";
import { paymentMethodLabel } from "@/lib/payment-method";
import { getCategoryIcon } from "@/lib/category-icons";
import { cn } from "@/lib/utils";
import type { TableSortBinding } from "@/lib/table-sort";
import type { CompraParcelada as Installment, Fatura as Invoice } from "@/types/domain";
import type { Link } from "@/types/hateoas";
import styles from "@/components/templates/FinanceDashboard.module.css";

function invoiceDueDate(invoice: Invoice) {
  const monthIndex = invoice.mes - 1;
  const lastDayOfMonth = new Date(invoice.ano, invoice.mes, 0).getDate();
  const dueDay = Math.min(invoice.cartao.diaVencimento, lastDayOfMonth);

  return new Date(invoice.ano, monthIndex, dueDay, 12, 0, 0, 0);
}

function asRecord(item: unknown): Record<string, unknown> {
  return item && typeof item === "object" ? (item as Record<string, unknown>) : {};
}

function installmentPurchaseNote(installment: Installment) {
  const note = installment.descricaoFormaPagamento?.trim();
  return note || undefined;
}

function InstallmentPaymentCell({ installment }: { installment: Installment }) {
  if (installment.formaPagamento === "CARTAO" && installment.cartao) {
    return (
      <TextCell>
        <CardTag color={installment.cartao.cor} name={installment.cartao.nome} />
      </TextCell>
    );
  }

  return (
    <TextCell>
      <CardTag color="#111827" name={paymentMethodLabel(installment.formaPagamento)} />
    </TextCell>
  );
}

function InstallmentProgressCell({ installment }: { installment: Installment }) {
  const { paid, total, remaining, progress } = getInstallmentProgress(installment);

  return (
    <TextCell>
      <div className={styles.installmentProgress}>
        <div className={styles.installmentProgressMeta}>
          <span className={styles.installmentProgressCount}>
            {paid}/{total}
          </span>
          <span className={styles.installmentProgressRemaining}>{remaining} restantes</span>
        </div>
        <div aria-hidden className={styles.installmentProgressBar}>
          <div className={styles.installmentProgressFill} style={{ width: `${progress}%` }} />
        </div>
      </div>
    </TextCell>
  );
}

function InstallmentParcelGroup({
  installment,
  collectionLinks,
  compact,
  installmentPaymentAvailable,
  onEdit,
  onDelete,
  onParcelPaymentChange,
  onInvoicePaymentChange,
}: {
  installment: Installment;
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  installmentPaymentAvailable?: boolean;
  onEdit: (item: Installment) => void;
  onDelete?: (id: string) => void;
  onParcelPaymentChange?: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
  onInvoicePaymentChange?: (invoiceId: string, isPaid: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const parcels = getInstallmentParcels(installment);
  const pendingCount = parcels.filter((parcel) => !parcel.pago).length;
  const canMarkCashPayment = Boolean(
    installmentPaymentAvailable && canMarkInstallmentPayment(installment) && onParcelPaymentChange
  );
  const end = new Date(installment.dataInicio);
  end.setMonth(end.getMonth() + installment.quantidadeParcelas - installment.parcelaInicial);
  const purchaseNote = installmentPurchaseNote(installment);

  return (
    <>
      <TableRow>
        <DescriptionCell
          subtitle={purchaseNote}
          title={
            <span className={styles.incomeExpandTitle}>
              {installment.descricao}
              <button
                aria-expanded={open}
                aria-label={open ? "Recolher parcelas" : "Expandir parcelas"}
                className={styles.incomeExpandBtn}
                onClick={() => setOpen((current) => !current)}
                type="button"
              >
                {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            </span>
          }
        />
        <TextCell>
          <CategoryTag
            color={installment.categoria.cor}
            icon={getCategoryIcon(installment.categoria?.icone)}
            name={installment.categoria.nome}
          />
        </TextCell>
        <MoneyCell
          subtitle={`total ${formatCurrency(installment.valorTotal)}`}
          tone="negative"
          value={installment.valorParcela}
        />
        <InstallmentPaymentCell installment={installment} />
        <InstallmentProgressCell installment={installment} />
        <MonthYearCell month={end.getMonth() + 1} year={end.getFullYear()} />
        <ActionsCell
          onDelete={
            compact || !onDelete || !collectionLinks || !itemAllowsDelete("installments", asRecord(installment), collectionLinks)
              ? undefined
              : () => onDelete(installment.id)
          }
          onEdit={
            !collectionLinks || !itemAllowsUpdate("installments", asRecord(installment), collectionLinks)
              ? undefined
              : () => onEdit(installment)
          }
        />
      </TableRow>
      {open
        ? parcels.map((parcel) => (
            <TableRow
              className={parcel.pago ? styles.incomeInstallmentRowPaid : undefined}
              key={`${installment.id}-${parcel.numero}`}
            >
              <DescriptionCell
                className={styles.incomeInstallmentCell}
                subtitle={formatMonthYear(parcel.mes, parcel.ano)}
                title={
                  <span className={styles.incomeInstallmentTitle}>
                    Parcela {parcel.numero}
                    {parcel.pago ? (
                      <CheckCircle2
                        aria-label="Paga"
                        className={styles.incomeInstallmentPaidIcon}
                        size={15}
                        strokeWidth={2.25}
                      />
                    ) : null}
                  </span>
                }
              />
              <MoneyCell tone="negative" value={installment.valorParcela} />
              <TextCell>
                <div className="flex flex-col items-start gap-1">
                  {canMarkCashPayment ? (
                    <PaymentStatusSelect
                      isPaid={parcel.pago}
                      onChange={(nextIsPaid) => onParcelPaymentChange!(installment, parcel.numero, nextIsPaid)}
                    />
                  ) : installment.formaPagamento === "CARTAO" && parcel.faturaCartaoId && onInvoicePaymentChange ? (
                    <PaymentStatusSelect
                      isPaid={parcel.pago}
                      onChange={(nextIsPaid) => onInvoicePaymentChange(parcel.faturaCartaoId!, nextIsPaid)}
                    />
                  ) : (
                    <PaymentStatusSelect isPaid={parcel.pago} readOnly />
                  )}
                  {installment.formaPagamento === "CARTAO" && parcel.faturaCartaoId ? (
                    <RouterLink
                      className="text-[0.6875rem] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                      to={hrefForInvoice({
                        invoiceId: parcel.faturaCartaoId,
                        month: parcel.mes,
                        year: parcel.ano,
                        cardId: installment.cartaoId,
                      })}
                    >
                      Ver fatura
                    </RouterLink>
                  ) : null}
                </div>
              </TextCell>
              <TableCell colSpan={3} />
            </TableRow>
          ))
        : null}
      {open && parcels.length > 0 ? (
        <TableRow className={styles.incomeInstallmentSummary}>
          <DescriptionCell
            className={styles.incomeInstallmentCell}
            subtitle={
              pendingCount > 0
                ? `${pendingCount} parcela${pendingCount > 1 ? "s" : ""} pendente${pendingCount > 1 ? "s" : ""}`
                : "Todas as parcelas foram pagas"
            }
            title="Resumo"
          />
          <InstallmentProgressCell installment={installment} />
          <TableCell colSpan={4} />
        </TableRow>
      ) : null}
    </>
  );
}

function InstallmentsTotalBar({
  count,
  monthLabel,
  monthTotal,
  remainingTotal,
}: {
  count: number;
  monthLabel: string;
  monthTotal: number;
  remainingTotal: number;
}) {
  return (
    <div className={styles.installmentsSummary}>
      <span className={styles.installmentsSummaryMeta}>
        {count} {count === 1 ? "parcelamento filtrado" : "parcelamentos filtrados"}
      </span>
      <div className={styles.installmentsSummaryGrid}>
        <div className={styles.installmentsSummaryItem}>
          <span className={styles.installmentsSummaryLabel}>Parcela · {monthLabel}</span>
          <strong className={styles.installmentsSummaryValue}>{formatCurrency(monthTotal)}</strong>
        </div>
        <div className={styles.installmentsSummaryItem}>
          <span className={styles.installmentsSummaryLabel}>Total restante</span>
          <strong className={cn(styles.installmentsSummaryValue, "amount-negative")}>
            {formatCurrency(remainingTotal)}
          </strong>
        </div>
      </div>
    </div>
  );
}

export function InstallmentsTable({
  installments,
  collectionLinks,
  compact,
  emptyMessage,
  installmentPaymentAvailable,
  onEdit,
  onDelete,
  onParcelPaymentChange,
  onInvoicePaymentChange,
  summary,
  sort,
}: {
  installments: Installment[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  emptyMessage?: string;
  installmentPaymentAvailable?: boolean;
  onEdit: (item: Installment) => void;
  onDelete?: (id: string) => void;
  onParcelPaymentChange?: (installment: Installment, installmentNumber: number, isPaid: boolean) => void;
  onInvoicePaymentChange?: (invoiceId: string, isPaid: boolean) => void;
  summary?: {
    count: number;
    monthLabel: string;
    monthTotal: number;
    remainingTotal: number;
  };
  sort?: TableSortBinding;
}) {
  const count = summary?.count ?? installments.length;
  const monthLabel =
    summary?.monthLabel ??
    new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(new Date());
  const monthTotal =
    summary?.monthTotal ??
    installments.reduce((sum, installment) => sum + moneyAmount(installment.valorParcela), 0);
  const remainingTotal =
    summary?.remainingTotal ??
    installments.reduce((sum, installment) => {
      const { remaining } = getInstallmentProgress(installment);
      return sum + remaining * moneyAmount(installment.valorParcela);
    }, 0);

  if (!installments.length) {
    return (
      <>
        <EmptyTableState message={emptyMessage} />
        <InstallmentsTotalBar
          count={count}
          monthLabel={monthLabel}
          monthTotal={monthTotal}
          remainingTotal={remainingTotal}
        />
      </>
    );
  }

  return (
    <>
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead icon={columnIcons.expense} kind="description" label="Compra" sort={sort} sortKey="description" />
          <ColumnHead kind="category" sort={sort} sortKey="category" />
          <ColumnHead kind="money" label="Parcela/mês" sort={sort} sortKey="money" />
          <ColumnHead kind="card" label="Pagamento" sort={sort} sortKey="payment" />
          <ColumnHead kind="installment" label="Progresso" sort={sort} sortKey="progress" />
          <ColumnHead kind="date" label="Término" sort={sort} sortKey="endDate" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {installments.map((installment) => (
          <InstallmentParcelGroup
            collectionLinks={collectionLinks}
            compact={compact}
            installment={installment}
            installmentPaymentAvailable={installmentPaymentAvailable}
            key={installment.id}
            onDelete={onDelete}
            onEdit={onEdit}
            onInvoicePaymentChange={onInvoicePaymentChange}
            onParcelPaymentChange={onParcelPaymentChange}
          />
        ))}
      </TableBody>
    </Table>
    <InstallmentsTotalBar
      count={count}
      monthLabel={monthLabel}
      monthTotal={monthTotal}
      remainingTotal={remainingTotal}
    />
    </>
  );
}

export function InvoiceTimeline({
  invoices,
  allInvoices,
  collectionLinks,
  highlightedInvoiceId,
  monthLabel,
  onDelete,
  onEdit,
  onPaymentChange,
  onNextMonth,
  onPreviousMonth,
  totalAmount,
}: {
  invoices: Invoice[];
  allInvoices?: Invoice[];
  collectionLinks: Record<string, Link>;
  highlightedInvoiceId?: string | null;
  monthLabel: string;
  onDelete: (id: string) => void;
  onEdit: (item: Invoice) => void;
  onPaymentChange?: (invoice: Invoice, isPaid: boolean) => void;
  onNextMonth: () => void;
  onPreviousMonth: () => void;
  totalAmount: number;
}) {
  const statsInvoices = allInvoices ?? invoices;
  const paidCount = statsInvoices.filter((invoice) => invoice.status === "PAGA").length;
  const openCount = statsInvoices.length - paidCount;

  useEffect(() => {
    if (!highlightedInvoiceId) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const element = document.getElementById(`invoice-${highlightedInvoiceId}`);
      if (!element) {
        return;
      }

      element.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [highlightedInvoiceId, invoices]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Timeline mensal</div>
          <h3 className="m-0 mt-1 text-lg font-semibold capitalize text-foreground">{monthLabel}</h3>
          <p className="m-0 mt-1 text-sm text-muted-foreground">
            {statsInvoices.length} fatura{statsInvoices.length === 1 ? "" : "s"} · {formatCurrency(totalAmount)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={onPreviousMonth} type="button" variant="secondary">
            <ChevronLeft size={16} />
            Mês anterior
          </Button>
          <Button onClick={onNextMonth} type="button" variant="secondary">
            Próximo mês
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Total do mês</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{formatCurrency(totalAmount)}</CardContent>
        </UiCard>
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Em aberto</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{openCount}</CardContent>
        </UiCard>
        <UiCard size="sm">
          <CardHeader>
            <CardTitle>Pagas</CardTitle>
          </CardHeader>
          <CardContent className="text-xl font-bold">{paidCount}</CardContent>
        </UiCard>
      </div>

      {invoices.length ? (
        <div className="relative grid gap-3 pl-5 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-px before:bg-border">
          {invoices.map((invoice) => (
            <div
              className={cn(
                "relative rounded-xl border border-border bg-card p-4 shadow-sm",
                highlightedInvoiceId === invoice.id && styles.invoiceTimelineHighlight
              )}
              id={`invoice-${invoice.id}`}
              key={invoice.id}
            >
              <span className="absolute -left-[1.1rem] top-5 size-3 rounded-full border-2 border-background bg-primary" />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="m-0 text-base font-semibold text-foreground">
                      <CardTag color={invoice.cartao.cor} name={invoice.cartao.nome} />
                    </h4>
                    {onPaymentChange ? (
                      <PaymentStatusSelect
                        isPaid={invoice.status === "PAGA"}
                        onChange={(nextIsPaid) => onPaymentChange(invoice, nextIsPaid)}
                      />
                    ) : (
                      <span
                        className={`badge ${
                          invoice.status === "PAGA"
                            ? "badge-success"
                            : invoice.status === "FECHADA"
                              ? "badge-warning"
                              : ""
                        }`}
                      >
                        {invoice.status}
                      </span>
                    )}
                  </div>
                  <p className="m-0 mt-1 text-sm text-muted-foreground">
                    Fatura de {String(invoice.mes).padStart(2, "0")}/{invoice.ano}
                  </p>
                  <p className="m-0 mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                    <CalendarDays size={14} />
                    Vence em {formatDate(invoiceDueDate(invoice).toISOString())}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Esperado</div>
                  <div className="text-sm font-semibold text-foreground">
                    {invoice.valorEsperado != null ? formatCurrency(invoice.valorEsperado) : "—"}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">Real</div>
                  <div className="text-lg font-bold text-foreground">{formatCurrency(invoice.valorReal)}</div>
                  {invoice.valorEsperado != null ? (
                    <div className="mt-1 text-xs text-muted-foreground">
                      Dif. {formatCurrency(invoice.valorReal - invoice.valorEsperado)}
                    </div>
                  ) : null}
                  <Actions
                    onDelete={
                      itemAllowsDelete("invoices", asRecord(invoice), collectionLinks)
                        ? () => onDelete(invoice.id)
                        : undefined
                    }
                    onEdit={
                      itemAllowsUpdate("invoices", asRecord(invoice), collectionLinks)
                        ? () => onEdit(invoice)
                        : undefined
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
          Nenhuma fatura encontrada para este mês com os filtros atuais.
        </div>
      )}
    </div>
  );
}

export function InvoicesTable({
  invoices,
  collectionLinks,
  compact,
  onEdit,
  onDelete,
  onPaymentChange,
  sort,
}: {
  invoices: Invoice[];
  collectionLinks?: Record<string, Link>;
  compact?: boolean;
  onEdit: (item: Invoice) => void;
  onDelete?: (id: string) => void;
  onPaymentChange?: (invoice: Invoice, isPaid: boolean) => void;
  sort?: TableSortBinding;
}) {
  if (!invoices.length) return <EmptyTableState />;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="card" sort={sort} sortKey="card" />
          <ColumnHead kind="month" sort={sort} sortKey="month" />
          <ColumnHead kind="status" sort={sort} sortKey="status" />
          <ColumnHead kind="money" label="Valor real" sort={sort} sortKey="money" />
          <ColumnHead kind="actions" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TextCell>
              <CardTag color={invoice.cartao.cor} name={invoice.cartao.nome} />
            </TextCell>
            <MonthYearCell month={invoice.mes} year={invoice.ano} />
            {onPaymentChange ? (
              <TextCell>
                <PaymentStatusSelect
                  isPaid={invoice.status === "PAGA"}
                  onChange={(nextIsPaid) => onPaymentChange(invoice, nextIsPaid)}
                />
              </TextCell>
            ) : (
              <StatusCell label={invoice.status} tone={invoiceStatusTone(invoice.status)} />
            )}
            <MoneyCell tone="negative" value={invoice.valorReal} />
            <ActionsCell
              onDelete={
                compact || !onDelete || !collectionLinks || !itemAllowsDelete("invoices", asRecord(invoice), collectionLinks)
                  ? undefined
                  : () => onDelete(invoice.id)
              }
              onEdit={
                !collectionLinks || !itemAllowsUpdate("invoices", asRecord(invoice), collectionLinks)
                  ? undefined
                  : () => onEdit(invoice)
              }
            />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
