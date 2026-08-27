import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { PageSection } from "@/components/moleculas/PageSection";
import { useIsMobile } from "@/hooks/useIsMobile";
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
  const isMobile = useIsMobile();

  const previousButton = (
    <Button
      aria-label="Período anterior"
      className="size-9 shrink-0 px-0"
      disabled={loading}
      onClick={onPrevious}
      size="sm"
      type="button"
      variant="secondary"
    >
      <ChevronLeft size={16} />
    </Button>
  );

  const nextButton = (
    <Button
      aria-label="Próximo período"
      className="size-9 shrink-0 px-0"
      disabled={loading}
      onClick={onNext}
      size="sm"
      type="button"
      variant="secondary"
    >
      <ChevronRight size={16} />
    </Button>
  );

  const resetButton = !isCurrentPeriod ? (
    <Button
      aria-label="Voltar ao período atual"
      disabled={loading}
      onClick={onReset}
      size="sm"
      type="button"
      variant="secondary"
    >
      <span className={dashboardStyles.periodNavigatorResetLabelFull}>Período atual</span>
      <span className={dashboardStyles.periodNavigatorResetLabelShort}>Atual</span>
    </Button>
  ) : null;

  if (isMobile) {
    return (
      <PageSection icon={CalendarDays} title="Período financeiro">
        <div className={dashboardStyles.periodStepper}>
          {previousButton}
          <div className={dashboardStyles.periodStepperMain}>
            <div className={dashboardStyles.periodStepperLabel}>{periodLabel}</div>
            {resetButton}
          </div>
          {nextButton}
        </div>
      </PageSection>
    );
  }

  return (
    <div className={dashboardStyles.periodNavigator}>
      <div className={dashboardStyles.periodNavigatorInfo}>
        <div className={dashboardStyles.periodNavigatorEyebrow}>Período financeiro</div>
        <div className={dashboardStyles.periodNavigatorLabel}>{periodLabel}</div>
      </div>
      <div className={dashboardStyles.periodNavigatorActions}>
        {resetButton}
        {previousButton}
        {nextButton}
      </div>
    </div>
  );
}
