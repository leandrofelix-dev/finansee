import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CalendarDays, CalendarRange, Flame, Minus, Percent, Plus, Shield, Target, TrendingUp, UserRound, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { apiFetchJson } from "@/lib/api-client";
import { notify } from "@/components/organismos/AppToast";
import { Button, IconButton } from "@/components/atoms/Button";
import { DateInput, Field, FieldGroup, MoneyInput, PercentInput, StyledInput } from "@/components/moleculas/FormControls";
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
  birthDate: string | null;
  retirementAge: number;
  desiredMonthlyIncome: number;
  realReturnRatePercent: number;
  withdrawalRatePercent: number;
  periodLabel: string;
  salarioMinimo?: {
    valor: number;
    vigencia: string | null;
    fonte: string;
    consultadoEm: string;
  };
  selic?: {
    valor: number;
    vigencia: string | null;
    fonte: string;
    consultadoEm: string;
    fallback?: boolean;
  };
};

type ProfileFinancialPreferencesFormProps = {
  currentInvestments?: number | null;
  currentReserve?: number | null;
  essentialFixed?: number | null;
  leftColumnExtra?: ReactNode;
  onSaved?: () => void;
  reserveDataLoading?: boolean;
};

function numberFromInput(value: string) {
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
}

function moneyString(value: number) {
  return Number.isFinite(value) ? String(value) : "";
}

function ageFromBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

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
        className={cn(styles.compactStepperButton, "size-7")}
        disabled={value <= min}
        label="Diminuir"
        onClick={() => onChange(clamp(value - step, min, max))}
        type="button"
        variant="secondary"
      >
        <Minus size={14} />
      </IconButton>
      <IconButton
        className={cn(styles.compactStepperButton, "size-7")}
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
  currentInvestments = 0,
  currentReserve = 0,
  essentialFixed = 0,
  leftColumnExtra,
  onSaved,
  reserveDataLoading = false,
}: ProfileFinancialPreferencesFormProps) {
  const [startDay, setStartDay] = useState(1);
  const [birthDate, setBirthDate] = useState("");
  const [retirementAge, setRetirementAge] = useState(60);
  const [desiredIncome, setDesiredIncome] = useState(0);
  const [desiredWages, setDesiredWages] = useState(0);
  const [returnRate, setReturnRate] = useState(4);
  const [withdrawalRate, setWithdrawalRate] = useState(4);
  const [minimumWage, setMinimumWage] = useState(1621);
  const [minimumWageHint, setMinimumWageHint] = useState("");
  const [selic, setSelic] = useState<PreferencesPayload["selic"] | null>(null);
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
  const invested = Math.max(0, currentInvestments ?? 0);
  const annualYieldRate = withdrawalRate / 100;
  const monthlyYieldFromInvestments =
    annualYieldRate > 0 ? (invested * annualYieldRate) / 12 : 0;
  const targetWealthForIncome =
    annualYieldRate > 0 && desiredIncome > 0 ? (desiredIncome * 12) / annualYieldRate : 0;
  const selicLabel = selic
    ? `Selic ${selic.valor.toLocaleString("pt-BR")}%${selic.vigencia ? ` · ${selic.vigencia}` : ""}`
    : null;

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
      const wage = data.salarioMinimo?.valor ?? 1621;
      setStartDay(data.financialPeriodStartDay);
      setBirthDate(data.birthDate ?? "");
      setRetirementAge(data.retirementAge ?? 60);
      setDesiredIncome(data.desiredMonthlyIncome ?? 0);
      setMinimumWage(wage);
      setMinimumWageHint(
        data.salarioMinimo
          ? `Salário mínimo: ${formatCurrency(data.salarioMinimo.valor)}${data.salarioMinimo.vigencia ? ` · vigência ${data.salarioMinimo.vigencia}` : ""}`
          : ""
      );
      setDesiredWages(
        wage > 0 ? Math.round(((data.desiredMonthlyIncome ?? 0) / wage) * 100) / 100 : 0
      );
      setReturnRate(data.realReturnRatePercent ?? 4);
      setWithdrawalRate(data.withdrawalRatePercent ?? 4);
      setSelic(data.selic ?? null);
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
          birthDate: birthDate || null,
          retirementAge,
          desiredMonthlyIncome: desiredIncome,
          realReturnRatePercent: returnRate,
          withdrawalRatePercent: withdrawalRate,
          emergencyReserveTargetMonths: targetMonths,
          emergencyReserveMarginPercent: marginPercent,
        },
      });
      setStartDay(data.financialPeriodStartDay);
      setBirthDate(data.birthDate ?? "");
      setRetirementAge(data.retirementAge ?? 60);
      setDesiredIncome(data.desiredMonthlyIncome ?? 0);
      setReturnRate(data.realReturnRatePercent ?? 4);
      setWithdrawalRate(data.withdrawalRatePercent ?? 4);
      setTargetMonths(data.emergencyReserveTargetMonths);
      setMarginPercent(data.emergencyReserveMarginPercent);
      if (minimumWage > 0) {
        setDesiredWages(Math.round(((data.desiredMonthlyIncome ?? 0) / minimumWage) * 100) / 100);
      }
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
          <section aria-labelledby="profile-birthdate-title" className={styles.prefCard}>
            <div className={styles.prefCardHeader}>
              <div className={styles.prefCardIcon}>
                <UserRound size={18} />
              </div>
              <div className={styles.prefCardHeading}>
                <h2 className={styles.prefCardTitle} id="profile-birthdate-title">
                  Dados pessoais
                </h2>
                <p className={styles.prefCardSubtitle}>Usada para calculos de evolução financeira.</p>
              </div>
            </div>
            <label className="grid gap-2 text-sm font-semibold text-foreground">
              <span>Data de nascimento</span>
              <DateInput
                defaultToToday={false}
                maxDate={new Date()}
                minDate={new Date(1900, 0, 1)}
                onChange={(event) => setBirthDate(event.target.value)}
                value={birthDate}
              />
            </label>
          </section>

          <section aria-labelledby="profile-retirement-title" className={styles.prefCard}>
            <div className={styles.prefCardHeader}>
              <div className={styles.prefCardIcon}>
                <Flame size={18} />
              </div>
              <div className={styles.prefCardHeading}>
                <h2 className={styles.prefCardTitle} id="profile-retirement-title">
                  Aposentadoria
                </h2>
                <p className={styles.prefCardSubtitle}>Usada para simular a aposentadoria.</p>
              </div>
            </div>

            <FieldGroup>
              <Field hint="Valores de hoje, sem inflação nominal." label="Renda mensal desejada">
                <MoneyInput
                  onChange={(event) => {
                    const next = numberFromInput(event.target.value);
                    setDesiredIncome(next);
                    setDesiredWages(minimumWage > 0 ? Math.round((next / minimumWage) * 100) / 100 : 0);
                  }}
                  value={moneyString(desiredIncome)}
                />
              </Field>
              <Field hint={minimumWageHint || undefined} label="Em salários mínimos">
                <StyledInput
                  inputMode="decimal"
                  min={0}
                  onChange={(event) => {
                    const next = numberFromInput(event.target.value);
                    setDesiredWages(next);
                    setDesiredIncome(Math.round(next * minimumWage * 100) / 100);
                  }}
                  step="0.1"
                  type="number"
                  value={desiredWages || ""}
                />
              </Field>
              <Field hint="Previsão de idade para viver de renda." label="Idade de aposentadoria">
                <StyledInput
                  min={Math.max((ageFromBirthDate(birthDate) ?? 18) + 1, 19)}
                  onChange={(event) => setRetirementAge(Number.parseInt(event.target.value, 10) || 60)}
                  step={1}
                  type="number"
                  value={retirementAge}
                />
              </Field>
              <Field
                hint="Quanto o investimento cresce por ano até a aposentadoria, já sem inflação. Não é garantia de rendimento."
                label="Retorno real anual"
              >
                <PercentInput
                  onChange={(event) => setReturnRate(numberFromInput(event.target.value))}
                  step="0.1"
                  value={String(returnRate)}
                />
              </Field>
              <div className={styles.yieldBlock}>
                <Field
                  hint="Rendimento anual do que você juntar. Só vira renda na aposentadoria — até lá nada é sacado. Pode usar a Selic do Banco Central ou outro percentual."
                  label="Rendimento do patrimônio"
                >
                  <PercentInput
                    onChange={(event) => setWithdrawalRate(numberFromInput(event.target.value))}
                    step="0.1"
                    value={String(withdrawalRate)}
                  />
                </Field>
                {selic ? (
                  <button
                    className={styles.selicApply}
                    onClick={() => setWithdrawalRate(selic.valor)}
                    type="button"
                  >
                    Usar {selicLabel}
                    {selic.fallback ? " (referência)" : ""}
                  </button>
                ) : null}
                <div className={styles.yieldPreview}>
                  <div className={styles.yieldPreviewStat}>
                    <span className={styles.yieldPreviewLabel}>Seus investimentos hoje</span>
                    <strong className={styles.yieldPreviewValue}>
                      {formatCurrency(monthlyYieldFromInvestments)}
                      <span>/mês</span>
                    </strong>
                    <span className={styles.prefCardSubtitle}>
                      {formatCurrency(invested)} a {withdrawalRate.toLocaleString("pt-BR")}% ao ano
                    </span>
                  </div>
                  <div className={styles.yieldPreviewStat}>
                    <span className={styles.yieldPreviewLabel}>Alvo na aposentadoria</span>
                    <strong className={styles.yieldPreviewValue}>
                      {desiredIncome > 0 && annualYieldRate > 0
                        ? formatCurrency(targetWealthForIncome)
                        : "—"}
                    </strong>
                    <span className={styles.prefCardSubtitle}>
                      {desiredIncome > 0
                        ? `Para receber ${formatCurrency(desiredIncome)}/mês a essa taxa`
                        : "Defina a renda mensal desejada"}
                    </span>
                  </div>
                </div>
              </div>
            </FieldGroup>
          </section>

          {leftColumnExtra}
        </div>

        <div className={styles.settingsColumn}>
        <section aria-labelledby="profile-reserve-target-title" className={styles.prefCard}>
          <div className={styles.prefCardHeader}>
            <div className={styles.prefCardIcon}>
              <Target size={18} />
            </div>
            <div className={styles.prefCardHeading}>
              <h2 className={styles.prefCardTitle} id="profile-reserve-target-title">
                Meta da reserva
              </h2>
              <p className={styles.prefCardSubtitle}>
                Valor necessário para garantir a segurança financeira.
              </p>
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
              <span className={styles.idealReserveLabel}>Meta de reserva (considerando gastos + margem)</span>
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
        </div>
      </div>

      <div className="flex justify-end">
        <Button loading={saving} type="submit">
          Salvar preferências
        </Button>
      </div>
    </form>
  );
}
