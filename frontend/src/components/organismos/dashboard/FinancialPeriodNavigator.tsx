import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import dashboardStyles from "./dashboard.module.css";

type FinancialPeriodNavigatorProps = {
  isCurrentPeriod: boolean;
  loading?: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onReset: () => void;
  periodLabel: string;
};

export function FinancialPeriodNavigator({
  isCurrentPeriod,
  loading = false,
  onNext,
  onPrevious,
  onReset,
  periodLabel,
}: FinancialPeriodNavigatorProps) {
  return (
    <div className={dashboardStyles.periodNavigator}>
      <div>
        <div className={dashboardStyles.periodNavigatorEyebrow}>Período financeiro</div>
        <div className={dashboardStyles.periodNavigatorLabel}>{periodLabel}</div>
      </div>
      <div className={dashboardStyles.periodNavigatorActions}>
        {!isCurrentPeriod ? (
          <Button disabled={loading} onClick={onReset} size="sm" type="button" variant="secondary">
            Período atual
          </Button>
        ) : null}
        <Button
          aria-label="Período anterior"
          disabled={loading}
          onClick={onPrevious}
          size="sm"
          type="button"
          variant="secondary"
        >
          <ChevronLeft size={16} />
        </Button>
        <Button
          aria-label="Próximo período"
          disabled={loading}
          onClick={onNext}
          size="sm"
          type="button"
          variant="secondary"
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}
