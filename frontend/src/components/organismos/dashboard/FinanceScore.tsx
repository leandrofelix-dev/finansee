import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Gauge,
  Layers,
  ListChecks,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/atoms/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/atoms/dialog";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FinanceHealthGauge, getFinanceHealthZoneColor } from "@/components/organismos/dashboard/FinanceHealthGauge";
import type { ReserveTargetProgress } from "@/components/organismos/dashboard/PatrimonyOverviewHeader";
import { useHideValues } from "@/hooks/useHideValues";

export type FinanceHealthTip = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export type FinanceHealthTopicId = "folga" | "carga" | "reserva";

export type FinanceHealthTopic = {
  id: FinanceHealthTopicId;
  label: string;
  weight: number;
  score: number;
  contribution: number;
  value: string;
  detail: string;
  icon: LucideIcon;
};

export type FinanceHealthFactor = {
  label: string;
  value: string;
  points: number;
  maxPoints: number;
  weightPercent: number;
  contribution: number;
  detail: string;
  icon: LucideIcon;
};

export type FinanceHealthInput = {
  projected: number;
  spendableIncome: number;
  reserveAmount: number;
  reserveTargetAmount?: number | null;
  reserveTarget?: ReserveTargetProgress | null;
  /** Pontos reais da evolução da reserva (aportes/retiradas). */
  reserveEvolution?: ReserveEvolutionSample[] | null;
  reserveTargetMonths?: number | null;
  availableForMisc?: number;
  committedOutflows?: number;
  daysRemaining?: number;
  periodDays?: number;
};

export type ReserveEvolutionSample = {
  data: string;
  saldo: number;
  variacao?: number;
};

export type FinanceHealthResult = {
  score: number;
  label: string;
  hint: string;
  topics: FinanceHealthTopic[];
};

export const FINANCE_HEALTH_WEIGHTS = {
  folga: 0.45,
  carga: 0.3,
  reserva: 0.25,
} as const;

function formatFactorPoints(points: number) {
  return Math.round(points).toString();
}

const dialogIconWrapClass =
  "flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground ring-1 ring-border";
const itemIconWrapClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-border";
const dialogItemCardClass =
  "rounded-[var(--finansee-radius-lg)] border border-border bg-card p-4";

export function financeHealthScoreBadgeStyle(score: number): CSSProperties {
  const color = getFinanceHealthZoneColor(score);

  return {
    backgroundColor: `color-mix(in srgb, ${color} 14%, var(--finansee-surface-elevated))`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 38%, transparent)`,
    color,
  };
}

export type FinanceScoreContentProps = {
  score: number;
  label: string;
  periodLabel?: string;
  projected: number;
  reserveAmount: number;
  spendableIncome: number;
  dailySpendingAllowance?: number;
  daysRemaining?: number;
  periodDays?: number;
  availableForMisc?: number;
  committedOutflows?: number;
  reserveTarget?: ReserveTargetProgress | null;
  topics?: FinanceHealthTopic[];
};

type FinanceScoreProps = FinanceScoreContentProps;

export function FinanceScoreContent({
  score,
  label,
  periodLabel,
  projected,
  reserveAmount,
  spendableIncome,
  dailySpendingAllowance = 0,
  daysRemaining,
  periodDays,
  availableForMisc = 0,
  committedOutflows = 0,
  reserveTarget = null,
  topics,
}: FinanceScoreProps) {
  const [showDetails, setShowDetails] = useState(false);
  const advice = useMemo(
    () =>
      buildFinanceHealthAdvice({
        availableForMisc,
        committedOutflows,
        dailySpendingAllowance,
        daysRemaining,
        label,
        periodDays,
        projected,
        reserveAmount,
        reserveTarget,
        score,
        spendableIncome,
        topics,
      }),
    [
      availableForMisc,
      committedOutflows,
      dailySpendingAllowance,
      daysRemaining,
      label,
      periodDays,
      projected,
      reserveAmount,
      reserveTarget,
      score,
      spendableIncome,
      topics,
    ]
  );

  return (
    <>
      <div className="grid gap-2">
        <FinanceHealthGauge label={label} score={score} />
        <button
          className="inline-flex items-center justify-center gap-1.5 pt-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          onClick={() => setShowDetails(true)}
          type="button"
        >
          <TrendingUp aria-hidden size={14} />
          Como melhorar?
        </button>
      </div>

      <FinanceHealthDetailDialog
        advice={advice}
        label={label}
        onClose={() => setShowDetails(false)}
        open={showDetails}
        periodLabel={periodLabel}
        score={score}
      />
    </>
  );
}

export function FinanceScore({
  score,
  label,
  periodLabel,
  projected,
  reserveAmount,
  spendableIncome,
  dailySpendingAllowance,
  daysRemaining,
  periodDays,
  availableForMisc,
  committedOutflows,
  reserveTarget = null,
  topics,
}: FinanceScoreProps) {
  return (
    <Card className="rounded-[var(--finansee-radius-lg)]">
      <CardContent className="p-5">
        <FinanceScoreContent
          availableForMisc={availableForMisc}
          committedOutflows={committedOutflows}
          dailySpendingAllowance={dailySpendingAllowance}
          daysRemaining={daysRemaining}
          label={label}
          periodDays={periodDays}
          periodLabel={periodLabel}
          projected={projected}
          reserveAmount={reserveAmount}
          reserveTarget={reserveTarget}
          score={score}
          spendableIncome={spendableIncome}
          topics={topics}
        />
      </CardContent>
    </Card>
  );
}

export function FinanceHealthDetailDialog({
  advice,
  label,
  onClose,
  open,
  periodLabel,
  score,
}: {
  advice: { factors: FinanceHealthFactor[]; tips: FinanceHealthTip[] };
  label: string;
  onClose: () => void;
  open: boolean;
  periodLabel?: string;
  score: number;
}) {
  const { hidden } = useHideValues();
  const [tipsOpen, setTipsOpen] = useState(false);
  const tipCount = advice.tips.length;

  useEffect(() => {
    if (open) {
      setTipsOpen(false);
    }
  }, [open]);

  return (
    <Dialog onOpenChange={(next) => !next && onClose()} open={open}>
      <DialogContent className="flex max-h-[min(90vh,52rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-6 py-5 pr-14" variant="section">
          <div className="flex items-start gap-3">
            <span className={dialogIconWrapClass}>
              <Gauge aria-hidden className="size-5" />
            </span>
            <div className="grid min-w-0 flex-1 gap-2">
              <DialogTitle>Como melhorar sua saúde financeira</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2">
                {periodLabel ? (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                    <span>Período {periodLabel}</span>
                  </span>
                ) : null}
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                  style={hidden ? undefined : financeHealthScoreBadgeStyle(score)}
                >
                  {hidden ? "Oculto" : `${score}/100 · ${label}`}
                </span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-5 px-6 py-5">
          <section className="grid gap-3">
            <div className="flex items-center gap-2">
              <Activity aria-hidden className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">O que influencia sua nota</h3>
            </div>
            <div className="grid gap-3">
              {advice.factors.map((factor) => {
                const FactorIcon = factor.icon;

                return (
                  <article key={factor.label} className={dialogItemCardClass}>
                    <div className="flex items-start gap-3">
                      <span className={itemIconWrapClass}>
                        <FactorIcon aria-hidden className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="grid gap-1">
                            <div className="text-sm font-medium text-foreground">{factor.label}</div>
                            <div className="text-sm font-semibold tabular-nums text-foreground">{factor.value}</div>
                          </div>
                          <div className="grid shrink-0 justify-items-end gap-1">
                            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums text-muted-foreground ring-1 ring-border">
                              {formatFactorPoints(factor.points)}/{factor.maxPoints}
                            </span>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              peso {factor.weightPercent}% · +{factor.contribution.toFixed(1)}
                            </span>
                          </div>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{factor.detail}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {tipCount > 0 ? (
            <section className="grid gap-3">
              <button
                aria-controls="finance-health-tips"
                aria-expanded={tipsOpen}
                className="flex w-full items-center gap-2 rounded-md text-left transition-colors hover:text-foreground"
                onClick={() => setTipsOpen((current) => !current)}
                type="button"
              >
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                    !tipsOpen && "-rotate-90"
                  )}
                />
                <ListChecks aria-hidden className="size-4 text-muted-foreground" />
                <h3 className="min-w-0 flex-1 text-sm font-semibold text-foreground">Dicas</h3>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {tipCount} {tipCount === 1 ? "dica" : "dicas"}
                </span>
              </button>
              {tipsOpen ? (
                <div className="grid gap-3" id="finance-health-tips">
                  {advice.tips.map((tip) => {
                    const TipIcon = tip.icon;

                    return (
                      <article key={tip.title} className={cn("flex gap-3", dialogItemCardClass)}>
                        <span className={itemIconWrapClass}>
                          <TipIcon aria-hidden className="size-4" />
                        </span>
                        <div className="grid gap-1">
                          <div className="text-sm font-medium text-foreground">{tip.title}</div>
                          <p className="text-sm leading-relaxed text-muted-foreground">{tip.description}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : null}
            </section>
          ) : null}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function clamp01to100(value: number) {
  return Math.max(0, Math.min(100, value));
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** Folga do período: projeção / renda → 0–100. */
export function scoreFolga(projected: number, spendableIncome: number) {
  const income = Math.max(spendableIncome, 1);

  if (projected < 0) {
    const deficitRatio = Math.min(1.5, Math.abs(projected) / income);
    return clamp01to100(40 - deficitRatio * (40 / 1.5));
  }

  if (spendableIncome <= 0) {
    return projected > 0 ? 60 : 40;
  }

  const ratio = projected / spendableIncome;

  if (ratio < 0.08) {
    return clamp01to100(40 + (ratio / 0.08) * 20);
  }
  if (ratio < 0.18) {
    return clamp01to100(60 + ((ratio - 0.08) / 0.1) * 15);
  }
  if (ratio < 0.3) {
    return clamp01to100(75 + ((ratio - 0.18) / 0.12) * 15);
  }

  return clamp01to100(90 + Math.min(10, ((ratio - 0.3) / 0.2) * 10));
}

/** Carga comprometida (fixos+faturas+parcelas+dívidas) / renda → 0–100. */
export function scoreCarga(committedOutflows: number, spendableIncome: number) {
  if (spendableIncome <= 0) {
    return committedOutflows > 0 ? 30 : 70;
  }

  const load = Math.max(0, committedOutflows) / spendableIncome;

  if (load <= 0.5) {
    return clamp01to100(100 - (load / 0.5) * 20);
  }
  if (load <= 0.7) {
    return clamp01to100(80 - ((load - 0.5) / 0.2) * 30);
  }
  if (load <= 0.9) {
    return clamp01to100(50 - ((load - 0.7) / 0.2) * 30);
  }

  return clamp01to100(20 - Math.min(20, ((load - 0.9) / 0.3) * 20));
}

/** Nível absoluto: saldo vs meta (fallback: meses de renda) → 0–100. */
export function scoreReservaLevel(
  reserveAmount: number,
  spendableIncome: number,
  reserveTargetAmount?: number | null
) {
  if (reserveAmount <= 0) {
    return 0;
  }

  if (reserveTargetAmount && reserveTargetAmount > 0) {
    const progress = reserveAmount / reserveTargetAmount;
    if (progress >= 1) return 100;
    if (progress >= 0.5) return clamp01to100(50 + ((progress - 0.5) / 0.5) * 50);
    return clamp01to100((progress / 0.5) * 50);
  }

  if (spendableIncome <= 0) {
    if (reserveAmount >= 30000) return 100;
    if (reserveAmount >= 18000) return 78;
    if (reserveAmount >= 10000) return 53;
    if (reserveAmount >= 5000) return 31;
    return 13;
  }

  const monthsOfIncome = reserveAmount / spendableIncome;

  if (monthsOfIncome >= 12) return 100;
  if (monthsOfIncome >= 6) return 84;
  if (monthsOfIncome >= 3) return 62;
  if (monthsOfIncome >= 1) return 40;
  if (monthsOfIncome >= 0.5) return 22;
  return 11;
}

export function summarizeReserveEvolution(
  points: ReserveEvolutionSample[],
  options: { asOf?: Date; lookbackDays?: number } = {}
) {
  const lookbackDays = Math.max(14, options.lookbackDays ?? 90);
  const asOf = options.asOf ? startOfLocalDay(options.asOf) : startOfLocalDay(new Date());
  const sorted = points
    .map((point) => ({
      ...point,
      day: startOfLocalDay(new Date(point.data)),
    }))
    .filter((point) => !Number.isNaN(point.day.getTime()) && point.day.getTime() <= asOf.getTime())
    .sort((a, b) => a.day.getTime() - b.day.getTime());

  if (sorted.length === 0) {
    return null;
  }

  const windowStart = new Date(asOf);
  windowStart.setDate(windowStart.getDate() - lookbackDays);

  const inWindow = sorted.filter((point) => point.day.getTime() >= windowStart.getTime());
  const series = inWindow.length >= 2 ? inWindow : sorted;
  if (series.length < 2) {
    return null;
  }

  const start = series[0]!;
  const end = series[series.length - 1]!;
  const daySpan = Math.max(
    1,
    Math.round((end.day.getTime() - start.day.getTime()) / (24 * 60 * 60 * 1000))
  );
  const netChange = end.saldo - start.saldo;
  const monthlyPace = netChange * (30 / daySpan);

  return {
    daySpan,
    endBalance: end.saldo,
    hasHistory: true,
    monthlyPace,
    netChange,
    startBalance: start.saldo,
  };
}

/** Trajetória recente da reserva (crescimento/queda) → 0–100. */
export function scoreReservaTrend(
  summary: NonNullable<ReturnType<typeof summarizeReserveEvolution>>,
  reserveAmount: number,
  reserveTargetAmount?: number | null,
  targetMonths = 6
) {
  const { netChange, monthlyPace } = summary;

  if (netChange < -1) {
    const base = Math.max(reserveAmount - netChange, 1);
    const declineRatio = Math.min(1, Math.abs(netChange) / base);
    return clamp01to100(28 - declineRatio * 28);
  }

  if (netChange <= 1) {
    return reserveAmount > 0 ? 38 : 0;
  }

  const months = Math.max(1, targetMonths);
  const remaining = Math.max(0, (reserveTargetAmount ?? 0) - reserveAmount);

  if (!reserveTargetAmount || reserveTargetAmount <= 0) {
    if (monthlyPace >= reserveAmount * 0.08) return 88;
    if (monthlyPace > 0) return 68;
    return 50;
  }

  if (remaining <= 0) {
    return 100;
  }

  if (monthlyPace <= 0) {
    return 38;
  }

  const monthsNeeded = remaining / monthlyPace;
  if (monthsNeeded <= months) return 100;
  if (monthsNeeded <= months * 2) {
    return clamp01to100(100 - ((monthsNeeded - months) / months) * 25);
  }
  if (monthsNeeded <= months * 4) {
    return clamp01to100(75 - ((monthsNeeded - months * 2) / (months * 2)) * 25);
  }

  return clamp01to100(50 - Math.min(20, (monthsNeeded - months * 4) * 2));
}

/**
 * Reserva = nível atual vs meta misturado com a evolução recente.
 * Sem histórico de movimentos, cai no nível absoluto.
 */
export function scoreReserva(
  reserveAmount: number,
  spendableIncome: number,
  reserveTargetAmount?: number | null,
  evolution?: ReserveEvolutionSample[] | null,
  options: { targetMonths?: number | null; asOf?: Date } = {}
) {
  const level = scoreReservaLevel(reserveAmount, spendableIncome, reserveTargetAmount);
  if (reserveAmount <= 0) {
    return 0;
  }

  const summary = evolution?.length
    ? summarizeReserveEvolution(evolution, { asOf: options.asOf })
    : null;
  if (!summary) {
    return level;
  }

  const trend = scoreReservaTrend(
    summary,
    reserveAmount,
    reserveTargetAmount,
    options.targetMonths ?? 6
  );

  // Evolução pesa de verdade: estoque baixo com aportes consistentes sobe a nota.
  return clamp01to100(level * 0.55 + trend * 0.45);
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function scoreLabel(score: number) {
  if (score >= 92) return "Excelente";
  if (score >= 78) return "Bom";
  if (score >= 58) return "Regular";
  if (score >= 35) return "Ruim";
  return "Péssimo";
}

function scoreHint(projected: number, reserveAmount: number, spendableIncome: number) {
  if (projected < 0) {
    const reserveNote =
      reserveAmount > 0
        ? ` A reserva de ${formatCurrency(reserveAmount)} ajuda, mas a projeção do período ainda está no negativo.`
        : "";
    return `Projeção negativa de ${formatCurrency(projected)} ao fim do período.${reserveNote} Revise gastos fixos, faturas e parcelamentos.`;
  }

  const parts: string[] = [`Projeção de ${formatCurrency(projected)} ao fim do período`];

  if (reserveAmount > 0) {
    parts.push(`reserva de ${formatCurrency(reserveAmount)}`);
  } else if (spendableIncome > 0) {
    parts.push("considere fortalecer a reserva de emergência");
  }

  return `${parts.join(" e ")}, considerando a renda do período.`;
}

function reserveTargetLabel(reserveTarget: ReserveTargetProgress) {
  if (reserveTarget.months > 0) {
    return `${formatCurrency(reserveTarget.targetAmount)} (${reserveTarget.months} ${
      reserveTarget.months === 1 ? "mês" : "meses"
    } · +${reserveTarget.marginPercent}%)`;
  }

  return formatCurrency(reserveTarget.targetAmount);
}

function folgaDetail(projected: number, spendableIncome: number) {
  if (projected < 0) {
    return "Com projeção negativa, este tópico puxa a nota para baixo. Priorize cortar saídas ou aumentar entradas ainda neste período.";
  }
  if (spendableIncome <= 0) {
    return "Sem renda prevista no período, vale revisar se todas as entradas estão cadastradas.";
  }
  const ratio = projected / spendableIncome;
  if (ratio < 0.08) {
    return "A sobra ao fim do período está apertada em relação à renda. Pequenos ajustes já melhoram este tópico.";
  }
  if (ratio < 0.18) {
    return "Há margem, mas ainda dá para crescer guardando mais ao fim do período.";
  }
  return "Boa folga projetada para o período. Manter essa sobra consistente sustenta notas mais altas.";
}

function cargaDetail(loadPercent: number) {
  if (loadPercent <= 50) {
    return "Pouca parte da renda está engessada em compromissos. Isso deixa espaço para avulsos e reserva.";
  }
  if (loadPercent <= 70) {
    return "Carga moderada. Evite novos fixos ou parcelamentos sem renda extra.";
  }
  if (loadPercent <= 90) {
    return "Grande parte da renda já está comprometida. Reduzir fixos, faturas ou parcelas melhora este tópico.";
  }
  return "Renda quase toda comprometida. A folga para imprevistos e avulsos fica muito pequena.";
}

function reservaDetail(
  reserveAmount: number,
  spendableIncome: number,
  reserveTarget: ReserveTargetProgress | null,
  evolutionSummary: ReturnType<typeof summarizeReserveEvolution> = null
) {
  if (reserveAmount <= 0) {
    return "Sem reserva cadastrada, este tópico fica zerado. Comece separando um valor fixo a cada período.";
  }

  const evolutionNote = (() => {
    if (!evolutionSummary) return null;
    const { netChange, monthlyPace, daySpan } = evolutionSummary;
    const windowLabel =
      daySpan >= 60 ? "nos últimos meses" : daySpan >= 20 ? "nas últimas semanas" : "no período recente";

    if (netChange < -1) {
      return `A evolução recente está em queda (${formatCurrency(netChange)} ${windowLabel}).`;
    }
    if (netChange > 1) {
      const pace =
        monthlyPace > 0
          ? ` Ritmo aproximado de ${formatCurrency(monthlyPace)}/mês.`
          : "";
      return `A evolução recente soma ${formatCurrency(netChange)} ${windowLabel}.${pace}`;
    }
    return `A evolução recente está estável ${windowLabel}.`;
  })();

  if (reserveTarget && reserveTarget.targetAmount > 0) {
    const progress = reserveAmount / reserveTarget.targetAmount;
    if (progress >= 1) {
      return [
        `Você atingiu a meta configurada de ${reserveTargetLabel(reserveTarget)}.`,
        evolutionNote,
      ]
        .filter(Boolean)
        .join(" ");
    }
    if (progress >= 0.5) {
      return [
        `Reserva em bom caminho em relação à meta de ${reserveTargetLabel(reserveTarget)}.`,
        evolutionNote,
      ]
        .filter(Boolean)
        .join(" ");
    }
    return [
      `Saldo ainda abaixo da meta de ${reserveTargetLabel(reserveTarget)}.`,
      evolutionNote ?? "A nota também considera a trajetória de aportes e retiradas, não só o valor atual.",
    ]
      .filter(Boolean)
      .join(" ");
  }

  if (evolutionNote) {
    return evolutionNote;
  }

  if (spendableIncome <= 0) {
    return "Sua reserva já contribui para a nota. Configure a meta da reserva no perfil para calibrar melhor.";
  }

  const months = reserveAmount / spendableIncome;
  if (months >= 6) {
    return "Reserva sólida em relação à renda do período.";
  }
  if (months >= 3) {
    return "Reserva em bom caminho. Configure ou revise a meta no perfil para acompanhar o progresso.";
  }
  return "Reserva abaixo do ideal. Configure a meta no perfil e fortaleça os aportes.";
}

function buildTopics(input: FinanceHealthInput): FinanceHealthTopic[] {
  const {
    projected,
    spendableIncome,
    reserveAmount,
    reserveTargetAmount = null,
    reserveTarget = null,
    reserveEvolution = null,
    reserveTargetMonths = null,
    committedOutflows = 0,
  } = input;

  const resolvedReserveTarget =
    reserveTarget ??
    (reserveTargetAmount && reserveTargetAmount > 0
      ? {
          marginPercent: 0,
          months: reserveTargetMonths ?? 0,
          progress: Math.min(1, reserveAmount / reserveTargetAmount),
          remaining: Math.max(0, reserveTargetAmount - reserveAmount),
          targetAmount: reserveTargetAmount,
        }
      : null);

  const evolutionSummary = reserveEvolution?.length
    ? summarizeReserveEvolution(reserveEvolution)
    : null;
  const targetAmount = resolvedReserveTarget?.targetAmount ?? reserveTargetAmount;
  const folgaScore = scoreFolga(projected, spendableIncome);
  const cargaScore = scoreCarga(committedOutflows, spendableIncome);
  const reservaScore = scoreReserva(
    reserveAmount,
    spendableIncome,
    targetAmount,
    reserveEvolution,
    { targetMonths: resolvedReserveTarget?.months || reserveTargetMonths || 6 }
  );

  const income = Math.max(spendableIncome, 0);
  const loadPercent = income > 0 ? (Math.max(0, committedOutflows) / income) * 100 : 0;
  const progressPercent =
    targetAmount && targetAmount > 0
      ? Math.min(100, Math.round((reserveAmount / targetAmount) * 100))
      : null;

  return [
    {
      contribution: folgaScore * FINANCE_HEALTH_WEIGHTS.folga,
      detail: folgaDetail(projected, spendableIncome),
      icon: TrendingUp,
      id: "folga",
      label: "Sobra prevista",
      score: folgaScore,
      value: formatCurrency(projected),
      weight: FINANCE_HEALTH_WEIGHTS.folga,
    },
    {
      contribution: cargaScore * FINANCE_HEALTH_WEIGHTS.carga,
      detail: cargaDetail(loadPercent),
      icon: Layers,
      id: "carga",
      label: "Renda comprometida",
      score: cargaScore,
      value: `${loadPercent.toFixed(0)}% da renda`,
      weight: FINANCE_HEALTH_WEIGHTS.carga,
    },
    {
      contribution: reservaScore * FINANCE_HEALTH_WEIGHTS.reserva,
      detail: reservaDetail(reserveAmount, spendableIncome, resolvedReserveTarget, evolutionSummary),
      icon: ShieldCheck,
      id: "reserva",
      label: "Reserva de emergência",
      score: reservaScore,
      value:
        progressPercent !== null
          ? `${formatCurrency(reserveAmount)} · ${progressPercent}% da meta`
          : formatCurrency(reserveAmount),
      weight: FINANCE_HEALTH_WEIGHTS.reserva,
    },
  ];
}

export function computeFinanceScore(input: FinanceHealthInput): FinanceHealthResult {
  const topics = buildTopics(input);
  const score = clampScore(topics.reduce((sum, topic) => sum + topic.contribution, 0));

  return {
    hint: scoreHint(input.projected, input.reserveAmount, input.spendableIncome),
    label: scoreLabel(score),
    score,
    topics,
  };
}

export function buildFinanceHealthAdvice({
  projected,
  reserveAmount,
  spendableIncome,
  dailySpendingAllowance = 0,
  daysRemaining,
  availableForMisc = 0,
  committedOutflows = 0,
  score,
  label,
  reserveTarget = null,
  reserveEvolution = null,
  topics,
}: {
  projected: number;
  reserveAmount: number;
  spendableIncome: number;
  dailySpendingAllowance?: number;
  daysRemaining?: number;
  periodDays?: number;
  availableForMisc?: number;
  committedOutflows?: number;
  score: number;
  label: string;
  reserveTarget?: ReserveTargetProgress | null;
  reserveEvolution?: ReserveEvolutionSample[] | null;
  topics?: FinanceHealthTopic[];
}): { factors: FinanceHealthFactor[]; tips: FinanceHealthTip[] } {
  const resolvedTopics =
    topics ??
    computeFinanceScore({
      availableForMisc,
      committedOutflows,
      projected,
      reserveAmount,
      reserveEvolution,
      reserveTarget,
      reserveTargetAmount: reserveTarget?.targetAmount ?? null,
      reserveTargetMonths: reserveTarget?.months ?? null,
      spendableIncome,
    }).topics;

  const factors: FinanceHealthFactor[] = resolvedTopics.map((topic) => ({
    contribution: topic.contribution,
    detail: topic.detail,
    icon: topic.icon,
    label: topic.label,
    maxPoints: 100,
    points: topic.score,
    value: topic.value,
    weightPercent: Math.round(topic.weight * 100),
  }));

  const tips: FinanceHealthTip[] = [];
  const income = Math.max(spendableIncome, 0);
  const surplusRatio = income > 0 ? projected / income : 0;
  const cargaTopic = resolvedTopics.find((topic) => topic.id === "carga");

  if (projected < 0) {
    tips.push({
      description:
        "Revise fixos, faturas de cartão, parcelamentos e dívidas previstas neste período. Cortar ou adiar um compromisso pode virar a projeção.",
      icon: Target,
      title: "Feche o período no positivo",
    });
    tips.push({
      description: `Você precisa recuperar cerca de ${formatCurrency(Math.abs(projected))} para equilibrar as contas até o fim do período.`,
      icon: ArrowUpRight,
      title: "Defina um alvo de ajuste",
    });
  } else if (surplusRatio < 0.18) {
    tips.push({
      description:
        "Tente aumentar a sobra ao fim do período guardando um pouco mais a cada semana ou reduzindo gastos variáveis.",
      icon: TrendingUp,
      title: "Amplie a margem do período",
    });
  }

  if (cargaTopic && cargaTopic.score < 50) {
    tips.push({
      description:
        "Fixos, faturas e parcelas estão pesando demais na renda. Evite novos compromissos até a carga cair.",
      icon: Layers,
      title: "Alivie a carga comprometida",
    });
  }

  if (reserveTarget && reserveTarget.targetAmount > 0 && reserveTarget.remaining > 0) {
    tips.push({
      description: `Meta: ${reserveTargetLabel(reserveTarget)}. Faltam cerca de ${formatCurrency(reserveTarget.remaining)} para chegar lá.`,
      icon: PiggyBank,
      title: "Fortaleça a reserva de emergência",
    });
  } else if (reserveAmount <= 0) {
    tips.push({
      description:
        "Cadastre e alimente a reserva no saldo atual. Mesmo valores pequenos, mas constantes, melhoram a nota ao longo do tempo.",
      icon: PiggyBank,
      title: "Comece uma reserva",
    });
  }

  if (dailySpendingAllowance > 0 && daysRemaining) {
    tips.push({
      description: `Depois dos avulsos já feitos, tente não passar de ${formatCurrency(dailySpendingAllowance)} por dia nos ${daysRemaining} ${daysRemaining === 1 ? "dia restante" : "dias restantes"}.`,
      icon: CalendarDays,
      title: "Use a média diária como teto",
    });
  } else if (dailySpendingAllowance <= 0 && projected >= 0) {
    tips.push({
      description:
        "Não há folga diária para extras neste período. Evite compras por impulso até as entradas cobrirem melhor as saídas.",
      icon: Activity,
      title: "Segure gastos variáveis",
    });
  }

  if (score >= 92 || label === "Excelente") {
    tips.push({
      description:
        "Continue com a mesma disciplina: preserve a reserva, evite aumentar fixos sem renda nova e monitore a projeção a cada período.",
      icon: Sparkles,
      title: "Mantenha o que está funcionando",
    });
  } else if (tips.length === 0) {
    tips.push({
      description:
        "Acompanhe entradas e saídas previstas, ajuste o que for possível neste período e reforce a reserva aos poucos.",
      icon: ClipboardList,
      title: "Revise o planejamento do período",
    });
  }

  return { factors, tips: tips.slice(0, 4) };
}
