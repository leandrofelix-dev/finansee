import type { ReactNode } from "react";
import { PiggyBank, TrendingUp } from "lucide-react";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { FilterChips } from "@/components/moleculas/FilterChips";
import { formatCurrency } from "@/lib/format";
import { PATRIMONY_VIEWS, type PatrimonyView } from "@/lib/patrimony-views";
import styles from "./dashboard.module.css";

type PatrimonyOverviewHeaderProps = {
  actions?: ReactNode;
  investmentsAmount: number;
  onViewChange?: (view: PatrimonyView) => void;
  reserveAmount: number;
  showViewLabel?: boolean;
  showViewToggle?: boolean;
  view?: PatrimonyView;
};

export function PatrimonyOverviewHeader({
  actions,
  investmentsAmount,
  onViewChange,
  reserveAmount,
  showViewLabel = true,
  showViewToggle = true,
  view = "reserve",
}: PatrimonyOverviewHeaderProps) {
  const isReserve = !showViewToggle || view === "reserve";
  const primaryAmount = isReserve ? reserveAmount : investmentsAmount;

  return (
    <div className={showViewToggle ? "grid min-w-0 gap-4" : "min-w-0"}>
      <article className={styles.balanceHero}>
        <div>
          <DashboardSectionTitle
            className="text-sm font-medium text-muted-foreground"
            icon={isReserve ? PiggyBank : TrendingUp}
            iconSize={14}
          >
            {isReserve ? "Reserva de emergência" : "Outros investimentos"}
          </DashboardSectionTitle>
          <div className={styles.balanceValue}>{formatCurrency(primaryAmount)}</div>
          {isReserve && investmentsAmount > 0 ? (
            <div className={styles.balanceHint}>Outros investimentos: {formatCurrency(investmentsAmount)}</div>
          ) : null}
          {!isReserve && reserveAmount > 0 ? (
            <div className={styles.balanceHint}>Reserva de emergência: {formatCurrency(reserveAmount)}</div>
          ) : null}
        </div>

        {actions ? <div className={styles.balanceActions}>{actions}</div> : null}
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
