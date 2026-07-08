import { useState, type ReactNode } from "react";
import { ChevronDown, PiggyBank, TrendingUp } from "lucide-react";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { FilterChips } from "@/components/moleculas/FilterChips";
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
  const [expanded, setExpanded] = useState(false);
  const isReserve = !showViewToggle || view === "reserve";
  const primaryAmount = isReserve ? reserveAmount : investmentsAmount;
  const showReserveTarget = isReserve && reserveTarget && reserveTarget.targetAmount > 0;
  const title = isReserve ? "Reserva de emergência" : "Outros investimentos";

  return (
    <div className={showViewToggle ? "grid min-w-0 gap-4" : "min-w-0"}>
      <article className={cn(styles.balanceHero, !expanded && styles.balanceHeroCollapsed)}>
        <div>
          <div className={styles.balanceHeroHeader}>
            <DashboardSectionTitle
              className="text-sm font-medium text-muted-foreground"
              icon={isReserve ? PiggyBank : TrendingUp}
              iconSize={14}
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
              <ChevronDown
                aria-hidden
                className={cn(styles.balanceHeroChevron, expanded && styles.balanceHeroChevronOpen)}
                size={16}
              />
            </button>
          </div>

          <div className={styles.balanceValue}>{formatCurrency(primaryAmount)}</div>

          {showReserveTarget ? (
            <div className={styles.reserveTarget}>
              <div className={cn(styles.reserveTargetMeta, styles.balanceHeroDetails)}>
                <span>
                  Meta: {formatCurrency(reserveTarget.targetAmount)} · {reserveTarget.months}{" "}
                  {reserveTarget.months === 1 ? "mês" : "meses"} · +{reserveTarget.marginPercent}%
                </span>
                <span className={styles.reserveTargetPercent}>{formatPercent(reserveTarget.progress)}</span>
              </div>
              <div
                aria-label={`Progresso da reserva: ${formatPercent(reserveTarget.progress)}`}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={Math.round(Math.min(1, reserveTarget.progress) * 100)}
                className={styles.reserveTargetTrack}
                role="progressbar"
              >
                <div
                  className={styles.reserveTargetFill}
                  style={{ width: `${Math.min(100, Math.max(0, reserveTarget.progress * 100))}%` }}
                />
              </div>
              <div className={cn(styles.reserveTargetHint, styles.balanceHeroDetails)}>
                {reserveTarget.remaining > 0
                  ? `Faltam ${formatCurrency(reserveTarget.remaining)} para a meta`
                  : "Meta da reserva atingida"}
              </div>
            </div>
          ) : null}

          <div className={styles.balanceHeroDetails} id="patrimony-overview-details">
            {isReserve && !showReserveTarget && investmentsAmount > 0 ? (
              <div className={styles.balanceHint}>Outros investimentos: {formatCurrency(investmentsAmount)}</div>
            ) : null}
            {!isReserve && reserveAmount > 0 ? (
              <div className={styles.balanceHint}>Reserva de emergência: {formatCurrency(reserveAmount)}</div>
            ) : null}
          </div>
        </div>

        {actions ? <div className={cn(styles.balanceActions, styles.balanceHeroDetails)}>{actions}</div> : null}
      </article>

      {showViewToggle && onViewChange ? (
        <FilterChips
          aria-label="Alternar visualização do patrimônio"
          label={showViewLabel ? "Visualizar" : undefined}
          onChange={onViewChange}
          options={PATRIMONY_VIEWS}
          value={view}
        />
      ) : null}
    </div>
  );
}
