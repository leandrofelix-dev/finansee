import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  SquarePen,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { BankLogo } from "@/components/atoms/BankLogo";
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
  invoiceStatusTone,
  MoneyCell,
  MonthYearCell,
  StatusCell,
  TableMoneyFooter,
  TextCell,
} from "@/components/moleculas/TableColumns";
import { formatCurrency, formatDate, formatMonthYear } from "@/lib/format";
import {
  canMarkInstallmentPayment,
  itemAllowsDelete,
  itemAllowsUpdate,
} from "@/lib/hateoas-helpers";
import {
  buildInvoiceComposition,
  type InvoiceComposition,
  type InvoiceLineItem,
} from "@/lib/invoice-composition";
import { getInstallmentParcels, getInstallmentProgress } from "@/lib/installment-progress";
import { hrefForInvoice } from "@/lib/navigation";
import { paymentMethodLabel } from "@/lib/payment-method";
import { getCategoryIcon } from "@/lib/category-icons";
import { cn } from "@/lib/utils";
import type { TableSortBinding } from "@/lib/table-sort";
import type { Cartao, CompraParcelada as Installment, Fatura as Invoice, Movimentacao } from "@/types/domain";
import type { Link } from "@/types/hateoas";
import styles from "@/components/templates/FinanceDashboard.module.css";

function clampDayInMonth(year: number, monthIndex: number, day: number) {
  const lastDayOfMonth = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(day, lastDayOfMonth);
}

function invoiceDueDate(invoice: Invoice) {
  const monthIndex = invoice.mes - 1;
  const dueDay = clampDayInMonth(invoice.ano, monthIndex, invoice.cartao.diaVencimento);
  return new Date(invoice.ano, monthIndex, dueDay, 12, 0, 0, 0);
}

function asRecord(item: unknown): Record<string, unknown> {
  return item && typeof item === "object" ? (item as Record<string, unknown>) : {};
}

function invoiceEffectiveAmount(invoice: Invoice) {
  if (invoice.valorRealManual) {
    return invoice.valorReal;
  }

  return invoice.valorEsperado ?? invoice.valorReal;
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
}

function daysUntilDate(date: Date, from = new Date()) {
  const start = startOfLocalDay(from).getTime();
  const target = startOfLocalDay(date).getTime();
  return Math.round((target - start) / 86_400_000);
}

function formatInvoiceShortDate(date: Date) {
  return date
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    .replace(/\./g, "")
    .toUpperCase();
}

type InvoiceDueTone = "danger" | "warning" | "success" | "muted";

function invoiceDueMeta(invoice: Invoice): { label: string; tone: InvoiceDueTone } | null {
  if (invoice.status === "PAGA") {
    return null;
  }

  const days = daysUntilDate(invoiceDueDate(invoice));

  if (days < 0) {
    return {
      label: days === -1 ? "1 dia atrás" : `${Math.abs(days)} dias atrás`,
      tone: "danger",
    };
  }

  if (days === 0) {
    return { label: "Hoje", tone: "danger" };
  }

  if (days === 1) {
    return { label: "1 dia", tone: "danger" };
  }

  if (days <= 3) {
    return { label: `${days} dias`, tone: "danger" };
  }

  if (days <= 8) {
    return { label: `${days} dias`, tone: "warning" };
  }

  if (days <= 16) {
    return { label: `${days} dias`, tone: "success" };
  }

  return { label: `${days} dias`, tone: "muted" };
}

function dueToneBadgeClass(tone: InvoiceDueTone) {
  if (tone === "danger") return "badge badge-danger";
  if (tone === "warning") return "badge badge-warning";
  if (tone === "success") return "badge badge-success";
  return "badge";
}

const invoiceFieldLabelClass =
  "text-[0.7rem] font-bold uppercase tracking-[0.1em] text-muted-foreground";
const invoiceFieldValueClass =
  "mt-1.5 text-sm font-medium leading-none tabular-nums tracking-tight text-foreground";
const invoiceAmountValueClass =
  "mt-1.5 text-xl font-bold leading-none tracking-tight tabular-nums amount-negative";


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
          <div className={cn(styles.installmentProgressFill, "finansee-progress-fill")} style={{ width: `${progress}%` }} />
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
  onInvoicePaymentChange: _onInvoicePaymentChange,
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
    installmentPaymentAvailable && canMarkInstallmentPayment(installment.formaPagamento) && onParcelPaymentChange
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
  sort?: TableSortBinding;
}) {
  if (!installments.length) {
    return <EmptyTableState message={emptyMessage} />;
  }

  const monthlyTotal = installments.reduce((sum, installment) => sum + installment.valorParcela, 0);

  return (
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
      <TableMoneyFooter
        countLabel={`${installments.length} ${installments.length === 1 ? "parcelamento" : "parcelamentos"}`}
        labelColSpan={2}
        tone="negative"
        total={monthlyTotal}
        trailingColSpan={4}
      />
    </Table>
  );
}

function InvoiceCompositionBlock({
  composition,
  editItem,
}: {
  composition: InvoiceComposition;
  editItem?: (item: InvoiceLineItem) => (() => void) | undefined;
}) {
  const cashWidth = composition.total > 0 ? (composition.cash / composition.total) * 100 : 0;
  const installmentWidth = composition.total > 0 ? (composition.installments / composition.total) * 100 : 0;

  return (
    <div className="mt-5 min-w-0">
      <div className={invoiceFieldLabelClass}>Resumo da fatura</div>
      <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-muted">
        {cashWidth > 0 ? (
          <div className="h-full bg-sky-500" style={{ width: `${cashWidth}%` }} />
        ) : null}
        {installmentWidth > 0 ? (
          <div className="h-full bg-violet-500" style={{ width: `${installmentWidth}%` }} />
        ) : null}
      </div>
      <div className="mt-2 grid gap-1.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-2 text-muted-foreground">
            <span className="size-2 shrink-0 rounded-full bg-sky-500" />
            Compras à vista
          </span>
          <span className="shrink-0 tabular-nums">
            {formatCurrency(composition.cash)}
            <span className="ml-2 text-xs text-muted-foreground">{composition.cashPercent}%</span>
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex min-w-0 items-center gap-2 text-muted-foreground">
            <span className="size-2 shrink-0 rounded-full bg-violet-500" />
            Parcelamentos
          </span>
          <span className="shrink-0 tabular-nums">
            {formatCurrency(composition.installments)}
            <span className="ml-2 text-xs text-muted-foreground">{composition.installmentPercent}%</span>
          </span>
        </div>
      </div>

      <div className={cn(invoiceFieldLabelClass, "mt-5")}>Lançamentos</div>
      {composition.items.length ? (
        <ul className="mt-2 divide-y divide-border">
          {composition.items.map((item) => {
            const edit = editItem?.(item);

            return (
              <li className="flex items-start justify-between gap-3 py-2" key={item.id}>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">{item.description}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(item.date)} · {item.kindLabel}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <div className="text-sm font-medium tabular-nums amount-negative">
                    {formatCurrency(item.amount)}
                  </div>
                  {edit ? (
                    <Button
                      aria-label={
                        item.kind === "avista"
                          ? `Editar gasto ${item.description}`
                          : `Editar parcelamento ${item.description}`
                      }
                      className="size-7"
                      onClick={edit}
                      size="icon"
                      title={item.kind === "avista" ? "Editar gasto" : "Editar parcelamento"}
                      type="button"
                      variant="ghost"
                    >
                      <SquarePen size={14} />
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Nenhum lançamento nesta fatura.</p>
      )}
    </div>
  );
}

export function InvoiceTimeline({
  invoices,
  installments = [],
  transactions = [],
  collectionLinks,
  cardLinks,
  installmentLinks,
  transactionLinks,
  highlightedInvoiceId,
  monthLabel,
  monthInvoiceCount,
  onDelete,
  onEdit,
  onEditCard,
  onEditInstallment,
  onEditTransaction,
  onPaymentChange,
  onNextMonth,
  onPreviousMonth,
  onRecalculate,
  recalculating = false,
  totalAmount,
}: {
  invoices: Invoice[];
  installments?: Installment[];
  transactions?: Movimentacao[];
  collectionLinks: Record<string, Link>;
  cardLinks?: Record<string, Link>;
  installmentLinks?: Record<string, Link>;
  transactionLinks?: Record<string, Link>;
  highlightedInvoiceId?: string | null;
  monthLabel: string;
  monthInvoiceCount?: number;
  onDelete: (id: string) => void;
  onEdit: (item: Invoice) => void;
  onEditCard?: (card: Cartao) => void;
  onEditInstallment?: (item: Installment) => void;
  onEditTransaction?: (item: Movimentacao) => void;
  onPaymentChange?: (invoice: Invoice, isPaid: boolean) => void;
  onNextMonth: () => void;
  onPreviousMonth: () => void;
  onRecalculate?: () => void | Promise<void>;
  recalculating?: boolean;
  totalAmount: number;
}) {
  const invoiceCount = monthInvoiceCount ?? invoices.length;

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
    <div className="grid min-w-0 gap-4 md:gap-6">
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <Button
            aria-label="Mês anterior"
            className="size-8 shrink-0"
            onClick={onPreviousMonth}
            size="icon"
            type="button"
            variant="ghost"
          >
            <ChevronLeft size={16} />
          </Button>
          <div className="min-w-0 px-0.5">
            <h3 className="m-0 truncate text-base font-semibold capitalize tracking-tight text-foreground">
              {monthLabel}
            </h3>
            <p className="m-0 mt-0.5 truncate text-xs text-muted-foreground">
              {invoiceCount} fatura{invoiceCount === 1 ? "" : "s"}
            </p>
          </div>
          <Button
            aria-label="Próximo mês"
            className="size-8 shrink-0"
            onClick={onNextMonth}
            size="icon"
            type="button"
            variant="ghost"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
        {onRecalculate ? (
          <Button
            aria-label="Recalcular esperado"
            className="size-8 shrink-0"
            loading={recalculating}
            onClick={() => void onRecalculate()}
            size="icon"
            title="Recalcular esperado"
            type="button"
            variant="ghost"
          >
            <RefreshCw size={15} />
          </Button>
        ) : null}
      </div>

      {invoices.length ? (
        <div className="grid min-w-0 gap-4">
          <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {invoices.map((invoice) => {
              const due = invoiceDueDate(invoice);
              const dueMeta = invoiceDueMeta(invoice);
              const amount = invoiceEffectiveAmount(invoice);
              const composition = buildInvoiceComposition(invoice, installments, transactions);
              const canEdit = itemAllowsUpdate("invoices", asRecord(invoice), collectionLinks);
              const canDelete = itemAllowsDelete("invoices", asRecord(invoice), collectionLinks);
              const canEditCard =
                Boolean(onEditCard) && itemAllowsUpdate("cards", asRecord(invoice.cartao), cardLinks);
              const isPaid = invoice.status === "PAGA";

              function editCompositionItem(item: InvoiceLineItem) {
                if (item.source.resource === "transactions") {
                  const transaction = transactions.find((entry) => entry.id === item.source.id);
                  if (
                    !transaction ||
                    !onEditTransaction ||
                    !itemAllowsUpdate("transactions", asRecord(transaction), transactionLinks)
                  ) {
                    return undefined;
                  }

                  return () => onEditTransaction(transaction);
                }

                const installment = installments.find((entry) => entry.id === item.source.id);
                if (
                  !installment ||
                  !onEditInstallment ||
                  !itemAllowsUpdate("installments", asRecord(installment), installmentLinks)
                ) {
                  return undefined;
                }

                return () => onEditInstallment(installment);
              }

              return (
                <article
                  className={cn(
                    "group relative flex min-w-0 flex-col rounded-[var(--finansee-radius-lg)] border border-border bg-card p-4 text-card-foreground transition-opacity",
                    isPaid && "opacity-70",
                    highlightedInvoiceId === invoice.id && styles.invoiceTimelineHighlight
                  )}
                  id={`invoice-${invoice.id}`}
                  key={invoice.id}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <BankLogo
                      className="rounded-[var(--finansee-radius-sm)]"
                      color={invoice.cartao.cor}
                      name={invoice.cartao.nome}
                      size={40}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h4 className="m-0 min-w-0 truncate text-sm font-semibold leading-tight tracking-tight text-foreground">
                          {invoice.cartao.nome}
                        </h4>
                        {canEditCard ? (
                          <Button
                            aria-label={`Editar cartão ${invoice.cartao.nome}`}
                            className="size-7 shrink-0"
                            onClick={() => onEditCard?.(invoice.cartao)}
                            size="icon"
                            title={`Editar cartão ${invoice.cartao.nome}`}
                            type="button"
                            variant="ghost"
                          >
                            <SquarePen size={14} />
                          </Button>
                        ) : null}
                        {onPaymentChange ? (
                          <PaymentStatusSelect
                            isPaid={isPaid}
                            onChange={(nextIsPaid) => onPaymentChange(invoice, nextIsPaid)}
                          />
                        ) : null}
                      </div>
                      <p className="m-0 mt-1 truncate text-xs font-medium leading-none text-muted-foreground">
                        Fecha dia {invoice.cartao.diaFechamento}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5 self-start">
                      {canEdit || canDelete ? (
                        <Actions
                          onDelete={canDelete ? () => onDelete(invoice.id) : undefined}
                          onEdit={canEdit ? () => onEdit(invoice) : undefined}
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <div className={invoiceFieldLabelClass}>Vencimento</div>
                      <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className={cn(invoiceFieldValueClass, "mt-0")}>
                          {formatInvoiceShortDate(due)}
                        </span>
                        {dueMeta ? (
                          <span
                            className={cn(
                              dueToneBadgeClass(dueMeta.tone),
                              "h-5 shrink-0 px-1.5 text-[0.65rem] font-semibold leading-none"
                            )}
                          >
                            {dueMeta.label}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="min-w-0 text-right">
                      <div className={invoiceFieldLabelClass}>Valor</div>
                      <div className={invoiceAmountValueClass}>{formatCurrency(amount)}</div>
                    </div>
                  </div>

                  <InvoiceCompositionBlock composition={composition} editItem={editCompositionItem} />
                </article>
              );
            })}
          </div>

          <div className="flex min-w-0 items-baseline justify-between gap-3 border-t border-border pt-4">
            <span className="text-sm font-semibold text-foreground">
              Total · {invoiceCount} fatura{invoiceCount === 1 ? "" : "s"}
            </span>
            <span className="text-base font-bold tabular-nums tracking-tight amount-negative">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-[var(--finansee-radius-lg)] border border-dashed border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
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
  const total = invoices.reduce((sum, invoice) => sum + invoiceEffectiveAmount(invoice), 0);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <ColumnHead kind="card" sort={sort} sortKey="card" />
          <ColumnHead kind="month" sort={sort} sortKey="month" />
          <ColumnHead kind="status" sort={sort} sortKey="status" />
          <ColumnHead kind="money" label="Valor" sort={sort} sortKey="money" />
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
            <MoneyCell tone="negative" value={invoiceEffectiveAmount(invoice)} />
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
      <TableMoneyFooter
        countLabel={`${invoices.length} ${invoices.length === 1 ? "fatura" : "faturas"}`}
        labelColSpan={3}
        tone="negative"
        total={total}
        trailingColSpan={1}
      />
    </Table>
  );
}
