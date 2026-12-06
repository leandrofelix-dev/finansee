import { CalendarDays, ChevronLeft, ChevronRight, Pin } from "lucide-react";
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
  onTogglePin?: () => void;
  periodLabel: string;
  pinned?: boolean;
};

export function FinancialPeriodNavigator({
  isCurrentPeriod,
  loading = false,
  onNext,
  onPrevious,
  onReset,
  onTogglePin,
  periodLabel,
  pinned = false,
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

  const pinButton = onTogglePin ? (
    <Button
      aria-label="Fixar período"
      aria-pressed={pinned}
      disabled={loading}
      onClick={onTogglePin}
      size="sm"
      title={pinned ? "Remover o período salvo" : "Lembrar este período neste navegador"}
      type="button"
      variant={pinned ? "primary" : "secondary"}
    >
      <Pin aria-hidden="true" size={14} />
      Fixar
    </Button>
  ) : null;

  if (isMobile) {
    return (
      <PageSection icon={CalendarDays} title="Período financeiro">
        <div className={dashboardStyles.periodStepper}>
          {previousButton}
          <div className={dashboardStyles.periodStepperMain}>
            <div className={dashboardStyles.periodStepperLabel}>{periodLabel}</div>
            <div className="flex flex-wrap justify-center gap-1">
              {resetButton}
              {pinButton}
            </div>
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
        {pinButton}
        {resetButton}
        {previousButton}
        {nextButton}
      </div>
    </div>
  );
}
