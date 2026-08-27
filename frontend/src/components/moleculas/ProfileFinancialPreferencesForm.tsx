import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CalendarDays, CalendarRange, Minus, Percent, Plus, Shield, Target, TrendingUp, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetchJson } from "@/lib/api-client";
import { notify } from "@/components/organismos/AppToast";
import { Button, IconButton } from "@/components/atoms/Button";
import { Skeleton } from "@/components/atoms/Skeleton";
import { ProfilePreferencesSkeleton } from "@/components/moleculas/PageSkeletons";
import {
  computeReserveTargetPreview,
  formatPeriodLabel,
  getFinancialPeriodRange,
  weekdayInitialForCalendarDay,
} from "@/lib/financial-period-preview";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import styles from "@/pages/ProfilePage.module.css";

type PreferencesPayload = {
  financialPeriodStartDay: number;
  emergencyReserveTargetMonths: number;
  emergencyReserveMarginPercent: number;
  periodLabel: string;
};

type ProfileFinancialPreferencesFormProps = {
  currentReserve?: number | null;
  essentialFixed?: number | null;
  leftColumnExtra?: ReactNode;
  onSaved?: () => void;
  reserveDataLoading?: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function CompactStepper({
  ariaLabel,
  max,
  min,
  onChange,
  step = 1,
  value,
}: {
  ariaLabel: string;
  max: number;
  min: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
}) {
  return (
    <div aria-label={ariaLabel} className={styles.compactStepper} role="group">
      <IconButton
        className={styles.compactStepperButton}
        disabled={value <= min}
        label="Diminuir"
        onClick={() => onChange(clamp(value - step, min, max))}
        type="button"
        variant="secondary"
      >
        <Minus size={14} />
      </IconButton>
      <IconButton
        className={styles.compactStepperButton}
        disabled={value >= max}
        label="Aumentar"
        onClick={() => onChange(clamp(value + step, min, max))}
        type="button"
        variant="secondary"
      >
        <Plus size={14} />
      </IconButton>
    </div>
  );
}

export function ProfileFinancialPreferencesForm({
  currentReserve = 0,
  essentialFixed = 0,
  leftColumnExtra,
  onSaved,
  reserveDataLoading = false,
}: ProfileFinancialPreferencesFormProps) {
  const [startDay, setStartDay] = useState(1);
  const [targetMonths, setTargetMonths] = useState(3);
  const [marginPercent, setMarginPercent] = useState(20);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const dayStripRef = useRef<HTMLDivElement>(null);
  const selectedDayRef = useRef<HTMLButtonElement>(null);
  const weekdayReference = useMemo(() => new Date(), []);

  const previewPeriod = useMemo(() => getFinancialPeriodRange(startDay), [startDay]);
  const previewLabel = useMemo(() => formatPeriodLabel(previewPeriod), [previewPeriod]);
  const idealReserve = useMemo(
    () => computeReserveTargetPreview(essentialFixed ?? 0, targetMonths, marginPercent),
    [essentialFixed, marginPercent, targetMonths]
  );
  const reserveCurrent = Math.max(0, currentReserve ?? 0);
  const reserveRemaining = Math.max(0, idealReserve - reserveCurrent);
  const reserveProgress =
    idealReserve > 0 ? Math.min(1, reserveCurrent / idealReserve) : reserveCurrent > 0 ? 1 : 0;
  const reserveProgressPercent = Math.round(reserveProgress * 100);
  const showReserveStats = !reserveDataLoading;

  const dayOptions = useMemo(
    () =>
      Array.from({ length: 31 }, (_, index) => {
        const day = index + 1;
        return {
          day,
          weekday: weekdayInitialForCalendarDay(weekdayReference, day),
        };
      }),
    [weekdayReference]
  );

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetchJson<PreferencesPayload>("/api/v1/me/preferences");
      setStartDay(data.financialPeriodStartDay);
      setTargetMonths(data.emergencyReserveTargetMonths);
      setMarginPercent(data.emergencyReserveMarginPercent);
    } catch {
      notify({ title: "Não foi possível carregar preferências financeiras.", type: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  useEffect(() => {
    selectedDayRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [startDay, loading]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const toastId = "profile-financial-preferences";
    notify({ id: toastId, title: "Salvando preferências...", type: "loading" });
    try {
      const data = await apiFetchJson<PreferencesPayload>("/api/v1/me/preferences", {
        method: "PUT",
        body: {
          financialPeriodStartDay: startDay,
          emergencyReserveTargetMonths: targetMonths,
          emergencyReserveMarginPercent: marginPercent,
        },
      });
      setStartDay(data.financialPeriodStartDay);
      setTargetMonths(data.emergencyReserveTargetMonths);
      setMarginPercent(data.emergencyReserveMarginPercent);
      notify({ id: toastId, title: "Preferências atualizadas.", type: "success" });
      onSaved?.();
    } catch (error) {
      notify({
        id: toastId,
        title: error instanceof Error ? error.message : "Erro ao salvar preferências.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ProfilePreferencesSkeleton leftColumnExtra={leftColumnExtra} />;
  }

  return (
    <form className="grid gap-4" onSubmit={handleSave}>
      <div className={styles.settingsGrid}>
        <div className={styles.settingsColumn}>
          <section aria-labelledby="profile-preferences-title" className={styles.prefCard}>
            <div className={styles.prefCardHeader}>
              <div className={styles.prefCardIcon}>
                <CalendarRange size={18} />
              </div>
              <div className={styles.prefCardHeading}>
                <h2 className={styles.prefCardTitle} id="profile-preferences-title">
                  Período financeiro
                </h2>
                <p className={styles.prefCardSubtitle}>Selecione o dia que inicia seu ciclo</p>
              </div>
            </div>

            <div
              ref={dayStripRef}
              aria-label="Dia de início do ciclo"
              className={styles.dayStrip}
              role="listbox"
            >
              {dayOptions.map(({ day, weekday }) => {
                const active = startDay === day;
                return (
                  <button
                    key={day}
                    ref={active ? selectedDayRef : undefined}
                    aria-selected={active}
                    className={cn(styles.dayStripItem, active && styles.dayStripItemActive)}
                    onClick={() => setStartDay(day)}
                    role="option"
                    type="button"
                  >
                    <span className={styles.dayStripWeekday}>{weekday}</span>
                    <span className={styles.dayStripDay}>{day}</span>
                  </button>
                );
              })}
            </div>

            <div aria-live="polite" className={styles.periodFooter}>
              <CalendarDays aria-hidden size={14} />
              <span>
                Período atual: <strong>{previewLabel}</strong>
              </span>
            </div>
          </section>

          {leftColumnExtra}
        </div>

        <section aria-labelledby="profile-reserve-target-title" className={styles.prefCard}>
          <div className={styles.prefCardHeader}>
            <div className={styles.prefCardIcon}>
              <Target size={18} />
            </div>
            <div className={styles.prefCardHeading}>
              <h2 className={styles.prefCardTitle} id="profile-reserve-target-title">
                Meta da reserva
              </h2>
              <p className={styles.prefCardSubtitle}>Construa sua segurança financeira</p>
            </div>
          </div>

          <div className={styles.reserveValueGrid}>
            <div className={styles.reserveValueCard}>
              <div className={styles.reserveValueTop}>
                <span className={styles.reserveValueLabel}>
                  <CalendarRange aria-hidden size={13} />
                  Meses de reserva
                </span>
                <CompactStepper
                  ariaLabel="Meses de reserva"
                  max={36}
                  min={1}
                  onChange={setTargetMonths}
                  value={targetMonths}
                />
              </div>
              <div className={styles.reserveValueMain}>
                <span className={styles.reserveValueNumber}>{targetMonths}</span>
                <span className={styles.reserveValueUnit}>
                  {targetMonths === 1 ? "mês" : "meses"}
                </span>
              </div>
            </div>

            <div className={styles.reserveValueCard}>
              <div className={styles.reserveValueTop}>
                <span className={styles.reserveValueLabel}>
                  <Percent aria-hidden size={13} />
                  Variação
                </span>
                <CompactStepper
                  ariaLabel="Variação"
                  max={100}
                  min={0}
                  onChange={setMarginPercent}
                  step={5}
                  value={marginPercent}
                />
              </div>
              <div className={styles.reserveValueMain}>
                <span className={styles.reserveValueNumber}>{marginPercent}</span>
                <span className={styles.reserveValueUnit}>%</span>
              </div>
            </div>
          </div>

          <div className={styles.reserveStatus}>
            <div className={styles.reserveStatusStats}>
              <div className={styles.reserveStatusStat}>
                <span className={styles.reserveStatusLabel}>
                  <Wallet aria-hidden size={13} />
                  Saldo atual
                </span>
                {showReserveStats ? (
                  <strong className={styles.reserveStatusValue}>
                    {formatCurrency(reserveCurrent)}
                  </strong>
                ) : (
                  <Skeleton className="h-5 w-24" />
                )}
              </div>
              <div className={styles.reserveStatusStat}>
                <span className={styles.reserveStatusLabel}>
                  <Target aria-hidden size={13} />
                  Restante
                </span>
                {showReserveStats ? (
                  <strong className={styles.reserveStatusValue}>
                    {formatCurrency(reserveRemaining)}
                  </strong>
                ) : (
                  <Skeleton className="h-5 w-24" />
                )}
              </div>
              <div className={styles.reserveStatusStat}>
                <span className={styles.reserveStatusLabel}>
                  <TrendingUp aria-hidden size={13} />
                  Progresso
                </span>
                {showReserveStats ? (
                  <strong className={styles.reserveStatusValue}>{reserveProgressPercent}%</strong>
                ) : (
                  <Skeleton className="h-5 w-12" />
                )}
              </div>
            </div>
            <div
              aria-busy={!showReserveStats}
              aria-label={
                showReserveStats
                  ? `Progresso da reserva: ${reserveProgressPercent}%`
                  : "Carregando progresso da reserva"
              }
              aria-valuemax={100}
              aria-valuemin={0}
              aria-valuenow={showReserveStats ? reserveProgressPercent : 0}
              className={styles.reserveProgressTrack}
              role="progressbar"
            >
              <span
                className={cn(styles.reserveProgressFill, "finansee-progress-fill")}
                style={{ width: showReserveStats ? `${reserveProgressPercent}%` : "0%" }}
              />
            </div>
          </div>

          <Link className={styles.idealReserveRow} to="/patrimony">
            <span className={styles.idealReserveIcon}>
              <Shield aria-hidden size={16} />
            </span>
            <span className={styles.idealReserveText}>
              <span className={styles.idealReserveLabel}>Meta de reserva</span>
              {showReserveStats ? (
                <strong className={styles.idealReserveValue}>{formatCurrency(idealReserve)}</strong>
              ) : (
                <Skeleton className="h-5 w-28" />
              )}
            </span>
            <span aria-hidden className={styles.idealReserveChevron}>
              ›
            </span>
          </Link>
        </section>
      </div>

      <div className="flex justify-end">
        <Button loading={saving} type="submit">
          Salvar preferências
        </Button>
      </div>
    </form>
  );
}
