import { useState, type ReactNode } from "react";
import { ChevronDown, PiggyBank, TrendingUp } from "lucide-react";
import { AmountDisplay } from "@/components/moleculas/AmountDisplay";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { PageSection } from "@/components/moleculas/PageSection";
import { FilterChips } from "@/components/moleculas/FilterChips";
import { useHideValues } from "@/hooks/useHideValues";
import { useIsMobile } from "@/hooks/useIsMobile";
import { formatCurrency } from "@/lib/format";
import { PATRIMONY_VIEWS, type PatrimonyView } from "@/lib/patrimony-views";
import { cn } from "@/lib/utils";
import styles from "./dashboard.module.css";

export type ReserveTargetProgress = {
  months: number;
  marginPercent: number;
  targetAmount: number;
  progress: number;
  remaining: number;
};

type PatrimonyOverviewHeaderProps = {
  actions?: ReactNode;
  investmentsAmount: number;
  onViewChange?: (view: PatrimonyView) => void;
  reserveAmount: number;
  reserveTarget?: ReserveTargetProgress | null;
  showViewLabel?: boolean;
  showViewToggle?: boolean;
  view?: PatrimonyView;
};

function formatPercent(progress: number) {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: progress >= 0.1 || progress === 0 ? 0 : 1,
    style: "percent",
  }).format(Math.max(0, Math.min(1, progress)));
}

export function PatrimonyOverviewHeader({
  actions,
  investmentsAmount,
  onViewChange,
  reserveAmount,
  reserveTarget = null,
  showViewLabel = true,
  showViewToggle = true,
  view = "reserve",
}: PatrimonyOverviewHeaderProps) {
  const { hidden } = useHideValues();
  const isMobile = useIsMobile();
  const [expanded, setExpanded] = useState(false);
  const isReserve = !showViewToggle || view === "reserve";
  const primaryAmount = isReserve ? reserveAmount : investmentsAmount;
  const showReserveTarget = isReserve && reserveTarget && reserveTarget.targetAmount > 0;
  const title = isReserve ? "Reserva de emergência" : "Outros investimentos";
  const chevron = (
    <ChevronDown
      aria-hidden
      className={cn(styles.balanceHeroChevron, expanded && styles.balanceHeroChevronOpen)}
      size={18}
    />
  );

  const summaryBody = (
    <>
      {isMobile ? null : (
        <div className={styles.balanceHeroHeader}>
          <DashboardSectionTitle
            className="text-[length:var(--finansee-text-title)] font-semibold text-foreground"
            icon={isReserve ? PiggyBank : TrendingUp}
            iconSize={15}
          >
            {title}
          </DashboardSectionTitle>
          <button
            aria-controls="patrimony-overview-details"
            aria-expanded={expanded}
            aria-label={expanded ? `Minimizar ${title}` : `Expandir ${title}`}
            className={styles.balanceHeroToggle}
            onClick={() => setExpanded((current) => !current)}
            type="button"
          >
            {chevron}
          </button>
        </div>
      )}

      <div className={styles.balanceAmountRow}>
        <AmountDisplay className={styles.balanceValue} value={primaryAmount} />
        <div className={styles.balanceAmountMeta}>
          {showReserveTarget ? (
            <span className={cn(styles.reserveTargetPercent, styles.reserveTargetPercentInline)}>
              {hidden ? "••%" : formatPercent(reserveTarget.progress)}
            </span>
          ) : null}
          {isMobile ? chevron : null}
        </div>
      </div>
    </>
  );

  const card = (
    <article className={cn(styles.balanceHero, !expanded && styles.balanceHeroCollapsed)}>
      <div className={styles.balanceHeroMain}>
        {isMobile ? (
          <button
            aria-controls="patrimony-overview-details"
            aria-expanded={expanded}
            aria-label={expanded ? `Minimizar ${title}` : `Expandir ${title}`}
            className={styles.balanceHeroSummary}
            onClick={() => setExpanded((current) => !current)}
            type="button"
          >
            {summaryBody}
          </button>
        ) : (
          summaryBody
        )}

        {showReserveTarget ? (
          <div className={styles.reserveTarget}>
            <div className={cn(styles.reserveTargetMeta, styles.balanceHeroDetails)}>
              <span>
                {hidden
                  ? "Meta: •••••• · •• meses · +••%"
                  : `Meta: ${formatCurrency(reserveTarget.targetAmount)} · ${reserveTarget.months} ${reserveTarget.months === 1 ? "mês" : "meses"} · +${reserveTarget.marginPercent}%`}
              </span>
              <span className={styles.reserveTargetPercent}>
                {hidden ? "••%" : formatPercent(reserveTarget.progress)}
              </span>
            </div>
            <div
              aria-hidden={hidden}
              aria-label={
                hidden
                  ? "Progresso da reserva oculto"
                  : `Progresso da reserva: ${formatPercent(reserveTarget.progress)}`
              }
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={
                hidden ? undefined : Math.round(Math.min(1, reserveTarget.progress) * 100)
              }
              className={styles.reserveTargetTrack}
              role="progressbar"
            >
              <div
              className={cn(styles.reserveTargetFill, "finansee-progress-fill")}
              style={{
                width: `${hidden ? 0 : Math.min(100, Math.max(0, reserveTarget.progress * 100))}%`,
              }}
              />
            </div>
            <div className={cn(styles.reserveTargetHint, styles.balanceHeroDetails)}>
              {hidden
                ? "Meta da reserva oculta"
                : reserveTarget.remaining > 0
                  ? `Faltam ${formatCurrency(reserveTarget.remaining)} para a meta`
                  : "Meta da reserva atingida"}
            </div>
          </div>
        ) : null}

        <div className={styles.balanceHeroDetails} id="patrimony-overview-details">
          {isReserve && !showReserveTarget && investmentsAmount > 0 ? (
            <div className={styles.balanceHint}>
              Outros investimentos: <AmountDisplay value={investmentsAmount} />
            </div>
          ) : null}
          {!isReserve && reserveAmount > 0 ? (
            <div className={styles.balanceHint}>
              Reserva de emergência: <AmountDisplay value={reserveAmount} />
            </div>
          ) : null}
        </div>
      </div>

      {actions ? <div className={cn(styles.balanceActions, styles.balanceHeroDetails)}>{actions}</div> : null}
    </article>
  );

  const body = (
    <>
      {card}
      {showViewToggle && onViewChange ? (
        <FilterChips
          aria-label="Alternar visualização do patrimônio"
          label={showViewLabel ? "Visualizar" : undefined}
          onChange={onViewChange}
          options={PATRIMONY_VIEWS}
          value={view}
        />
      ) : null}
    </>
  );

  if (isMobile) {
    return (
      <PageSection icon={isReserve ? PiggyBank : TrendingUp} title={title}>
        {body}
      </PageSection>
    );
  }

  return <div className={showViewToggle ? "grid min-w-0 gap-4" : "min-w-0 md:h-full"}>{body}</div>;
}
