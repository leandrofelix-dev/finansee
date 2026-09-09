import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useHideValues } from "@/hooks/useHideValues";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  Coins,
  CreditCard,
  Info,
  Layers,
  PiggyBank,
  Receipt,
  Repeat,
  ShoppingBag,
  TrendingUp,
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
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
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
import { computePeriodMetricTotals } from "@/lib/period-metrics";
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
import { debtStatusTone } from "@/components/moleculas/TableColumns";
import { MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { cn } from "@/lib/utils";
import { useBottomSheetDrag } from "@/hooks/useBottomSheetDrag";
import { useIsMobile } from "@/hooks/useIsMobile";
import { FinanceHealthBar } from "@/components/organismos/dashboard/FinanceHealthBar";
import { FinanceScoreContent } from "@/components/organismos/dashboard/FinanceScore";
import type { FinanceHealthTopic } from "@/components/organismos/dashboard/FinanceScore";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { PageSection } from "@/components/moleculas/PageSection";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";
import type { ReserveTargetProgress } from "@/components/organismos/dashboard/PatrimonyOverviewHeader";
import type { Advice, CompraParcelada, DespesaFixa, Divida, Entrada, Fatura, Movimentacao, MovimentoPatrimonial } from "@/types/domain";

type MetricCardsProps = {
  hideScoreOnMobile?: boolean;
  showMetrics?: boolean;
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
  reserveMovements?: MovimentoPatrimonial[];
  financeScore: {
    score: number;
    label: string;
    hint: string;
    topics?: FinanceHealthTopic[];
  };
  projected: number;
  reserveAmount: number;
  daysRemaining: number;
  periodDays?: number;
  dailySpendingAllowance: number;
  availableForMisc?: number;
  miscSpentToDate?: number;
  committedOutflows?: number;
  reserveTarget?: ReserveTargetProgress | null;
  plannedReserveContribution?: number;
  plannedInvestmentContribution?: number;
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
  defaultOpen = false,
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
  paid,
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
  paid?: boolean;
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
            {paid !== undefined ? (
              <MetaBadge tone={debtStatusTone(paid)}>{paid ? "Pago" : "Pendente"}</MetaBadge>
            ) : null}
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
  aporte: { icon: PiggyBank },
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
      paid={receipt.paid}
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

function BreakdownOverlay({
  children,
  description,
  icon: Icon,
  onClose,
  title,
}: {
  children: ReactNode;
  description: string;
  icon: LucideIcon;
  onClose: () => void;
  title: string;
}) {
  const isMobile = useIsMobile();
  const sheetDrag = useBottomSheetDrag({
    enabled: isMobile,
    onDismiss: onClose,
  });

  if (isMobile) {
    return (
      <MobileOptionSheet
        description={description}
        onOpenChange={(next) => {
          if (!next) {
            sheetDrag.reset();
            onClose();
          }
        }}
        open
        sheetDrag={sheetDrag}
        title={title}
      >
        {children}
      </MobileOptionSheet>
    );
  }

  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open>
      <DialogContent className={breakdownDialogClass}>
        <BreakdownDialogHeader description={description} icon={Icon} title={title} />
        <DialogBody className="flex flex-col pt-4">{children}</DialogBody>
      </DialogContent>
    </Dialog>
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
  const description = `Organizado por tipo entre ${periodLabel}.`;

  return (
    <BreakdownOverlay description={description} icon={ArrowUpRight} onClose={onClose} title="Saídas do período">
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
    </BreakdownOverlay>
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
  const description = `Organizado por tipo entre ${periodLabel}.`;

  return (
    <BreakdownOverlay description={description} icon={ArrowDownLeft} onClose={onClose} title="Entradas do período">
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
    </BreakdownOverlay>
  );
}

export function MetricCards({
  hideScoreOnMobile = false,
  showMetrics = true,
  financeScore,
  income,
  expense,
  incomes,
  fixedExpenses,
  installments,
  debts,
  invoices,
  transactions,
  reserveMovements = [],
  period,
  periodLabel,
  projected,
  reserveAmount,
  daysRemaining,
  periodDays = daysRemaining,
  dailySpendingAllowance,
  availableForMisc = 0,
  miscSpentToDate = 0,
  committedOutflows = 0,
  reserveTarget = null,
  plannedReserveContribution = 0,
  plannedInvestmentContribution = 0,
}: MetricCardsProps) {
  const isMobile = useIsMobile();
  const { hidden } = useHideValues();
  const daysRemainingLabel = hidden ? "••" : String(daysRemaining);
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
      plannedInvestmentContribution,
      plannedReserveContribution,
      reserveMovements,
      transactions,
    });
  }, [
    debts,
    fixedExpenses,
    installments,
    invoices,
    period,
    plannedInvestmentContribution,
    plannedReserveContribution,
    reserveMovements,
    transactions,
  ]);
  const metrics = useMemo(() => {
    if (!periodRangeFromAdvice(period)) {
      return {
        incomeTotal: income,
        expenseTotal: expense,
        projectedTotal: projected,
        dailyAllowance: dailySpendingAllowance,
      };
    }

    return computePeriodMetricTotals({
      incomeReceipts,
      expenseReceipts,
      daysRemaining,
    });
  }, [
    dailySpendingAllowance,
    daysRemaining,
    expense,
    expenseReceipts,
    income,
    incomeReceipts,
    period,
    projected,
  ]);

  const scoreCard = (
    <Card
      className={cn(
        "h-full w-full rounded-[var(--finansee-radius-lg)]",
        hideScoreOnMobile && "max-md:hidden"
      )}
    >
      <CardContent className="flex h-full flex-col justify-center p-4">
        <FinanceScoreContent
          availableForMisc={availableForMisc}
          committedOutflows={committedOutflows}
          dailySpendingAllowance={metrics.dailyAllowance}
          daysRemaining={daysRemaining}
          label={financeScore.label}
          miscSpentToDate={miscSpentToDate}
          periodDays={periodDays}
          periodLabel={periodLabel}
          projected={metrics.projectedTotal}
          reserveAmount={reserveAmount}
          reserveTarget={reserveTarget}
          score={financeScore.score}
          spendableIncome={metrics.incomeTotal}
          topics={financeScore.topics}
        />
      </CardContent>
    </Card>
  );

  if (!showMetrics) {
    return scoreCard;
  }

  const periodSnapshot = (
    <article className={dashboardStyles.periodSnapshot}>
      <button
        className={dashboardStyles.periodSnapshotRow}
        onClick={() => setShowIncomeDetail(true)}
        type="button"
      >
        <span
          aria-hidden
          className={cn(dashboardStyles.periodSnapshotIcon, dashboardStyles.periodSnapshotIconIncome)}
        >
          <ArrowDownLeft size={14} />
        </span>
        <span className={dashboardStyles.periodSnapshotLabel}>Entradas</span>
        <span className={cn(dashboardStyles.periodSnapshotValue, "amount-positive")}>
          <AmountDisplay value={metrics.incomeTotal} />
        </span>
        <ChevronRight aria-hidden className={dashboardStyles.periodSnapshotChevron} size={16} />
      </button>
      <button
        className={dashboardStyles.periodSnapshotRow}
        onClick={() => setShowExpenseDetail(true)}
        type="button"
      >
        <span
          aria-hidden
          className={cn(dashboardStyles.periodSnapshotIcon, dashboardStyles.periodSnapshotIconExpense)}
        >
          <ArrowUpRight size={14} />
        </span>
        <span className={dashboardStyles.periodSnapshotLabel}>Saídas</span>
        <span className={cn(dashboardStyles.periodSnapshotValue, "amount-negative")}>
          <AmountDisplay value={metrics.expenseTotal} />
        </span>
        <ChevronRight aria-hidden className={dashboardStyles.periodSnapshotChevron} size={16} />
      </button>
      <div className={dashboardStyles.periodSnapshotResult}>
        <span className={dashboardStyles.periodSnapshotResultLabel}>
          {metrics.projectedTotal < 0 ? "Déficit previsto" : "Sobra prevista"}
        </span>
        <span className={cn(dashboardStyles.periodSnapshotResultValue, projectedClass(metrics.projectedTotal))}>
          <AmountDisplay value={metrics.projectedTotal} />
        </span>
        {metrics.dailyAllowance > 0 ? (
          <p className={dashboardStyles.periodSnapshotMeta}>
            <AmountDisplay value={metrics.dailyAllowance} /> / dia · {daysRemainingLabel} dias
          </p>
        ) : (
          <p className={dashboardStyles.periodSnapshotMeta}>
            {metrics.projectedTotal < 0 ? "Sem margem extra no período" : "Sem margem diária no período"}
          </p>
        )}
      </div>
    </article>
  );

  const desktopMetrics = (
    <div className={dashboardStyles.homeMetrics}>
          <Card className={cn("rounded-[var(--finansee-radius-lg)]", dashboardStyles.metricFlowCard)}>
            <CardContent className="grid gap-1.5 p-4">
              <button
                className="grid gap-1.5 rounded-lg text-left -m-2 p-2"
                onClick={() => setShowIncomeDetail(true)}
                type="button"
              >
                <div className="flex items-center justify-between gap-2">
                  <DashboardSectionTitle
                    className="text-sm font-medium text-muted-foreground"
                    icon={ArrowUpRight}
                    iconSize={14}
                  >
                    Entradas
                  </DashboardSectionTitle>
                  <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <div className={cn("font-bold tracking-tight amount-positive", dashboardStyles.metricFlowValue)}>
                  <AmountDisplay value={metrics.incomeTotal} />
                </div>
                <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground", dashboardStyles.metricFlowHint)}>
                  <ArrowUpRight aria-hidden size={12} />
                  Ver recebimentos previstos
                </span>
              </button>
            </CardContent>
          </Card>
          <Card className={cn("rounded-[var(--finansee-radius-lg)]", dashboardStyles.metricFlowCard)}>
            <CardContent className="grid gap-1.5 p-4">
              <button
                className="grid gap-1.5 rounded-lg text-left -m-2 p-2"
                onClick={() => setShowExpenseDetail(true)}
                type="button"
              >
                <div className="flex items-center justify-between gap-2">
                  <DashboardSectionTitle
                    className="text-sm font-medium text-muted-foreground"
                    icon={ArrowDownLeft}
                    iconSize={14}
                  >
                    Saídas
                  </DashboardSectionTitle>
                  <Info aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </div>
                <div className={cn("font-bold tracking-tight amount-negative", dashboardStyles.metricFlowValue)}>
                  <AmountDisplay value={metrics.expenseTotal} />
                </div>
                <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground", dashboardStyles.metricFlowHint)}>
                  <ArrowDownLeft aria-hidden size={12} />
                  Ver saídas previstas
                </span>
              </button>
            </CardContent>
          </Card>
          <Card
            className={cn(
              "rounded-[var(--finansee-radius-lg)] md:col-span-2",
              dashboardStyles.homeMetricsProjection,
              dashboardStyles.projectionCard,
              metrics.projectedTotal < 0 && dashboardStyles.projectionCardNegative
            )}
          >
            <CardContent className={cn("p-4", dashboardStyles.projectionCardContent)}>
              <div className="grid gap-1">
                <div className={dashboardStyles.projectionCardLabel}>
                  <TrendingUp aria-hidden className={dashboardStyles.projectionCardLabelIcon} size={15} />
                  {metrics.projectedTotal < 0 ? "Déficit previsto no período" : "Sobra prevista no período"}
                </div>
                <div
                  className={cn(
                    dashboardStyles.projectionCardValue,
                    projectedClass(metrics.projectedTotal)
                  )}
                >
                  <AmountDisplay value={metrics.projectedTotal} />
                </div>
              </div>

              {metrics.dailyAllowance > 0 ? (
                <>
                  <div className={dashboardStyles.projectionCardMeta}>
                    <div className={dashboardStyles.projectionCardMetaItem}>
                      <span className={dashboardStyles.projectionCardMetaLabel}>Média diária</span>
                      <span className={cn(dashboardStyles.projectionCardMetaValue, "tabular-nums")}>
                        <AmountDisplay value={metrics.dailyAllowance} />
                      </span>
                    </div>
                    <div className={dashboardStyles.projectionCardMetaItem}>
                      <span className={dashboardStyles.projectionCardMetaLabel}>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays aria-hidden size={11} />
                          Dias restantes
                        </span>
                      </span>
                      <span className={cn(dashboardStyles.projectionCardMetaValue, "tabular-nums")}>
                        {daysRemainingLabel}
                      </span>
                    </div>
                  </div>
                  <p className={dashboardStyles.projectionCardHint}>
                    Depois de fixos, aportes, faturas, parcelas e avulsos já feitos, esse é o teto médio por dia até o
                    fim do período.
                  </p>
                </>
              ) : (
                <p className={dashboardStyles.projectionCardHint}>
                  {metrics.projectedTotal < 0
                    ? "A projeção está negativa. Não há margem diária para gastos extras neste período."
                    : "Sem margem diária para gastos extras após fixos, aportes, faturas, parcelas e avulsos já registrados."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
  );

  return (
    <>
      {scoreCard}
      {isMobile ? (
        <PageSection icon={ArrowLeftRight} title="Resumo do período">
          {periodSnapshot}
        </PageSection>
      ) : (
        desktopMetrics
      )}

      {isMobile && hideScoreOnMobile ? (
        <div className={dashboardStyles.mobileHealthSlot}>
          <FinanceHealthBar
            key="finance-health-collapsed"
            availableForMisc={availableForMisc}
            committedOutflows={committedOutflows}
            dailySpendingAllowance={metrics.dailyAllowance}
            daysRemaining={daysRemaining}
            label={financeScore.label}
            miscSpentToDate={miscSpentToDate}
            periodDays={periodDays}
            periodLabel={periodLabel}
            projected={metrics.projectedTotal}
            reserveAmount={reserveAmount}
            reserveTarget={reserveTarget}
            score={financeScore.score}
            spendableIncome={metrics.incomeTotal}
            topics={financeScore.topics}
          />
        </div>
      ) : null}

      {showExpenseDetail ? (
        <ExpenseBreakdownDialog
          expenseTotal={metrics.expenseTotal}
          onClose={() => setShowExpenseDetail(false)}
          periodLabel={periodLabel}
          receipts={expenseReceipts}
        />
      ) : null}

      {showIncomeDetail ? (
        <IncomeBreakdownDialog
          incomeTotal={metrics.incomeTotal}
          onClose={() => setShowIncomeDetail(false)}
          periodLabel={periodLabel}
          receipts={incomeReceipts}
        />
      ) : null}
    </>
  );
}
