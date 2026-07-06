import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Coins,
  CreditCard,
  Info,
  Layers,
  Receipt,
  Repeat,
  ShoppingBag,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { Card, CardContent } from "@/components/atoms/card";
import { formatCurrency } from "@/lib/format";
import { buildGlobalSearchUrl } from "@/lib/global-search";
import {
  buildPeriodIncomeReceipts,
  groupPeriodIncomeReceipts,
  periodRangeFromAdvice,
  type PeriodIncomeKind,
  type PeriodIncomeReceipt,
  type PeriodIncomeSection,
} from "@/lib/income-receipts";
import {
  buildPeriodOutflowReceipts,
  groupPeriodOutflowReceipts,
  type PeriodOutflowKind,
  type PeriodOutflowReceipt,
  type PeriodOutflowSection,
} from "@/lib/period-outflows";
import {
  DateMetaBadge,
  MetaBadge,
  SearchResultItemContent,
} from "@/components/moleculas/search-result-item";
import { cn } from "@/lib/utils";
import { FinanceScoreContent } from "@/components/organismos/dashboard/FinanceScore";
import type { Advice, CompraParcelada, DespesaFixa, Divida, Entrada, Fatura, Movimentacao } from "@/types/domain";

type MetricCardsProps = {
  income: number;
  expense: number;
  periodLabel: string;
  period?: Advice["periodo"];
  incomes: Entrada[];
  fixedExpenses: DespesaFixa[];
  installments: CompraParcelada[];
  debts: Divida[];
  invoices: Fatura[];
  transactions: Movimentacao[];
  financeScore: {
    score: number;
    label: string;
    hint: string;
  };
  projected: number;
  periodDays: number;
  dailySpendingAllowance: number;
};

function projectedClass(projected: number) {
  if (projected > 0) return "amount-positive";
  if (projected < 0) return "amount-negative";
  return "amount-neutral";
}

const breakdownDividerClass =
  "border-[color-mix(in_srgb,var(--finansee-muted)_18%,var(--finansee-border))]";
const breakdownDialogClass =
  "flex max-h-[min(90vh,52rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl";
const breakdownHoverClass = "hover:bg-[var(--finansee-hover)]";
const breakdownIconWrapClass =
  "bg-[var(--finansee-surface-muted)] text-[var(--finansee-muted)] ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]";

type BreakdownSectionMeta = {
  icon: LucideIcon;
};

function BreakdownDialogHeader({
  description,
  icon: Icon,
  title,
}: {
  description: ReactNode;
  icon: LucideIcon;
  title: string;
}) {
  return (
    <DialogHeader className="pr-14" variant="section">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", breakdownIconWrapClass)}>
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="grid min-w-0 flex-1 gap-2">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
      </div>
    </DialogHeader>
  );
}

function CollapsibleBreakdownSection({
  title,
  itemCount,
  total,
  amountClass,
  meta,
  defaultOpen = true,
  children,
}: {
  title: string;
  itemCount: number;
  total: number;
  amountClass: string;
  meta: BreakdownSectionMeta;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = meta.icon;

  return (
    <section className={cn("border-b py-3 last:border-b-0 first:pt-0", breakdownDividerClass)}>
      <button
        aria-expanded={open}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-md px-1 py-1.5 text-left transition-colors",
          breakdownHoverClass
        )}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            !open && "-rotate-90"
          )}
        />
        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug text-foreground">{title}</h3>
          <p className="text-xs leading-snug text-muted-foreground">
            {itemCount} {itemCount === 1 ? "item" : "itens"}
          </p>
        </div>
        <span className={cn("shrink-0 text-sm font-semibold tabular-nums", amountClass)}>
          {formatCurrency(total)}
        </span>
      </button>
      {open ? <div className="mt-1.5 flex flex-col gap-0.5 pl-7">{children}</div> : null}
    </section>
  );
}

function BreakdownReceiptRow({
  description,
  date,
  amount,
  amountTone,
  detailLabel,
  meta,
  href,
  resourceId,
  onNavigate,
}: {
  description: string;
  date: Date;
  amount: number;
  amountTone: "success" | "danger";
  detailLabel?: string;
  meta: BreakdownSectionMeta;
  href: string;
  resourceId: string;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();

  return (
    <button
      className={cn(
        "flex w-full cursor-pointer items-start gap-2.5 rounded-md pl-5 pr-0 py-1.5 text-left text-sm text-foreground transition-colors",
        breakdownHoverClass
      )}
      type="button"
      onClick={() => {
        navigate(buildGlobalSearchUrl(href, description, resourceId));
        onNavigate?.();
      }}
    >
      <SearchResultItemContent
        compact
        icon={meta.icon}
        title={description}
        meta={
          <>
            {detailLabel ? <MetaBadge className="px-0">{detailLabel}</MetaBadge> : null}
            <DateMetaBadge className="px-0" date={date} />
          </>
        }
        metaSpread
        trailing={<MetaBadge tone={amountTone}>{formatCurrency(amount)}</MetaBadge>}
      />
    </button>
  );
}

const INCOME_SECTION_META: Record<PeriodIncomeKind, BreakdownSectionMeta> = {
  recorrente: { icon: Repeat },
  parcelada: { icon: Layers },
  isolada: { icon: Coins },
};

function IncomeReceiptRow({
  receipt,
  onNavigate,
}: {
  receipt: PeriodIncomeReceipt;
  onNavigate?: () => void;
}) {
  const meta = INCOME_SECTION_META[receipt.kind];

  return (
    <BreakdownReceiptRow
      amount={receipt.amount}
      amountTone="success"
      date={receipt.date}
      description={receipt.description}
      detailLabel={receipt.detailLabel}
      href={receipt.href}
      meta={meta}
      onNavigate={onNavigate}
      resourceId={receipt.resourceId}
    />
  );
}

function IncomeSectionBlock({
  section,
  onNavigate,
}: {
  section: PeriodIncomeSection;
  onNavigate?: () => void;
}) {
  const meta = INCOME_SECTION_META[section.kind];

  return (
    <CollapsibleBreakdownSection
      amountClass="amount-positive"
      itemCount={section.receipts.length}
      meta={meta}
      title={section.title}
      total={section.total}
    >
      {section.receipts.map((receipt) => (
        <IncomeReceiptRow
          key={`${section.kind}-${receipt.description}-${receipt.date.toISOString()}-${receipt.detailLabel ?? ""}`}
          onNavigate={onNavigate}
          receipt={receipt}
        />
      ))}
    </CollapsibleBreakdownSection>
  );
}

const OUTFLOW_SECTION_META: Record<PeriodOutflowKind, BreakdownSectionMeta> = {
  fixo: { icon: WalletCards },
  parcela: { icon: ShoppingBag },
  divida: { icon: AlertCircle },
  fatura: { icon: CreditCard },
  avulso: { icon: Receipt },
};

function OutflowReceiptRow({
  receipt,
  onNavigate,
}: {
  receipt: PeriodOutflowReceipt;
  onNavigate?: () => void;
}) {
  const meta = OUTFLOW_SECTION_META[receipt.kind];

  return (
    <BreakdownReceiptRow
      amount={receipt.amount}
      amountTone="danger"
      date={receipt.date}
      description={receipt.description}
      detailLabel={receipt.detailLabel}
      href={receipt.href}
      meta={meta}
      onNavigate={onNavigate}
      resourceId={receipt.resourceId}
    />
  );
}

function OutflowSectionBlock({
  section,
  onNavigate,
}: {
  section: PeriodOutflowSection;
  onNavigate?: () => void;
}) {
  const meta = OUTFLOW_SECTION_META[section.kind];

  return (
    <CollapsibleBreakdownSection
      amountClass="amount-negative"
      itemCount={section.receipts.length}
      meta={meta}
      title={section.title}
      total={section.total}
    >
      {section.receipts.map((receipt) => (
        <OutflowReceiptRow
          key={`${section.kind}-${receipt.description}-${receipt.date.toISOString()}-${receipt.detailLabel ?? ""}`}
          onNavigate={onNavigate}
          receipt={receipt}
        />
      ))}
    </CollapsibleBreakdownSection>
  );
}

function ExpenseBreakdownDialog({
  expenseTotal,
  onClose,
  periodLabel,
  receipts,
}: {
  expenseTotal: number;
  onClose: () => void;
  periodLabel: string;
  receipts: PeriodOutflowReceipt[];
}) {
  const sections = useMemo(() => groupPeriodOutflowReceipts(receipts), [receipts]);

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent className={breakdownDialogClass}>
        <BreakdownDialogHeader
          description={<>Organizado por tipo entre {periodLabel}.</>}
          icon={ArrowUpRight}
          title="Saídas do período"
        />
        <DialogBody className="flex flex-col pt-4">
          {sections.length > 0 ? (
            <div>
              {sections.map((section) => (
                <OutflowSectionBlock key={section.kind} onNavigate={onClose} section={section} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma saída prevista neste período.</p>
          )}

          <footer className={cn("mt-5 border-t pt-4", breakdownDividerClass)}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">Total do período</span>
              <span className="text-base font-bold tabular-nums amount-negative">{formatCurrency(expenseTotal)}</span>
            </div>
          </footer>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function IncomeBreakdownDialog({
  incomeTotal,
  onClose,
  periodLabel,
  receipts,
}: {
  incomeTotal: number;
  onClose: () => void;
  periodLabel: string;
  receipts: PeriodIncomeReceipt[];
}) {
  const sections = useMemo(() => groupPeriodIncomeReceipts(receipts), [receipts]);

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent className={breakdownDialogClass}>
        <BreakdownDialogHeader
          description={<>Organizado por tipo entre {periodLabel}.</>}
          icon={ArrowDownLeft}
          title="Entradas do período"
        />
        <DialogBody className="flex flex-col pt-4">
          {sections.length > 0 ? (
            <div>
              {sections.map((section) => (
                <IncomeSectionBlock key={section.kind} onNavigate={onClose} section={section} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma entrada prevista neste período.</p>
          )}

          <footer className={cn("mt-5 border-t pt-4", breakdownDividerClass)}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted-foreground">Total do período</span>
              <span className="text-base font-bold tabular-nums amount-positive">{formatCurrency(incomeTotal)}</span>
            </div>
          </footer>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export function MetricCards({
  financeScore,
  income,
  expense,
  incomes,
  fixedExpenses,
  installments,
  debts,
  invoices,
  transactions,
  period,
  periodLabel,
  projected,
  periodDays,
  dailySpendingAllowance,
}: MetricCardsProps) {
  const [showIncomeDetail, setShowIncomeDetail] = useState(false);
  const [showExpenseDetail, setShowExpenseDetail] = useState(false);
  const incomeReceipts = useMemo(() => {
    const range = periodRangeFromAdvice(period);
    if (!range) {
      return [];
    }

    return buildPeriodIncomeReceipts(incomes, range);
  }, [incomes, period]);
  const expenseReceipts = useMemo(() => {
    const range = periodRangeFromAdvice(period);
    if (!range) {
      return [];
    }

    return buildPeriodOutflowReceipts({
      debts,
      fixedExpenses,
      installments,
      invoices,
      period: range,
      periodo: period,
      transactions,
    });
  }, [debts, fixedExpenses, installments, invoices, period, transactions]);

  return (
    <>
      <div className="grid gap-3 md:grid-cols-[minmax(180px,0.8fr)_minmax(260px,1.2fr)]">
        <div className="grid gap-3">
          <Card className="rounded-[var(--finansee-radius-lg)]">
            <CardContent className="grid gap-2 p-5">
              <button
                className="grid gap-2 rounded-lg text-left -m-2 p-2"
                onClick={() => setShowIncomeDetail(true)}
                type="button"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-muted-foreground">Entradas</div>
                  <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold tracking-tight amount-positive">{formatCurrency(income)}</div>
                <div className="text-sm text-muted-foreground">Período {periodLabel}</div>
                <span className="text-xs font-medium text-primary">Ver recebimentos previstos</span>
              </button>
            </CardContent>
          </Card>
          <Card className="rounded-[var(--finansee-radius-lg)]">
            <CardContent className="grid gap-2 p-5">
              <button
                className="grid gap-2 rounded-lg text-left -m-2 p-2"
                onClick={() => setShowExpenseDetail(true)}
                type="button"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-muted-foreground">Saídas</div>
                  <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <div className="text-2xl font-bold tracking-tight amount-negative">{formatCurrency(expense)}</div>
                <div className="text-sm text-muted-foreground">
                  Período {periodLabel} · fixos, parcelas cash/PIX, dívidas e faturas
                </div>
                <span className="text-xs font-medium text-primary">Ver saídas previstas</span>
              </button>
            </CardContent>
          </Card>
        </div>
        <Card className="rounded-[var(--finansee-radius-lg)]">
          <CardContent className="grid gap-3 p-5">
            <div className="grid gap-2">
              <div className="text-sm font-medium text-muted-foreground">Projeção para o fim do período</div>
              <div className={cn("text-2xl font-bold tracking-tight", projectedClass(projected))}>
                {formatCurrency(projected)}
              </div>
              {dailySpendingAllowance > 0 ? (
                <p className="text-sm leading-snug text-muted-foreground">
                  Com base no que sobra após fixos, faturas e parcelas em dinheiro, dá uma média de{" "}
                  <span className="font-medium text-foreground">{formatCurrency(dailySpendingAllowance)}</span> em
                  gastos por dia nos {periodDays} {periodDays === 1 ? "dia" : "dias"} do período.
                </p>
              ) : (
                <p className="text-sm leading-snug text-muted-foreground">
                  Sem margem diária para gastos extras neste período após fixos, faturas e parcelas em
                  dinheiro.
                </p>
              )}
            </div>
            <div className={cn("border-t pt-3", breakdownDividerClass)}>
              <FinanceScoreContent
                hint={financeScore.hint}
                label={financeScore.label}
                score={financeScore.score}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {showExpenseDetail ? (
        <ExpenseBreakdownDialog
          expenseTotal={expense}
          onClose={() => setShowExpenseDetail(false)}
          periodLabel={periodLabel}
          receipts={expenseReceipts}
        />
      ) : null}

      {showIncomeDetail ? (
        <IncomeBreakdownDialog
          incomeTotal={income}
          onClose={() => setShowIncomeDetail(false)}
          periodLabel={periodLabel}
          receipts={incomeReceipts}
        />
      ) : null}
    </>
  );
}
