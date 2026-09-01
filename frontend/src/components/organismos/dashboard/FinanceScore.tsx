import { useMemo, useState, type CSSProperties } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Gauge,
  Layers,
  ListChecks,
  PiggyBank,
  ShieldCheck,
  ShoppingBag,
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

export type FinanceHealthTopicId = "folga" | "ritmo" | "carga" | "reserva";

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
  miscSpentToDate?: number;
  availableForMisc?: number;
  committedOutflows?: number;
  daysRemaining?: number;
  periodDays?: number;
};

export type FinanceHealthResult = {
  score: number;
  label: string;
  hint: string;
  topics: FinanceHealthTopic[];
};

export const FINANCE_HEALTH_WEIGHTS = {
  folga: 0.35,
  ritmo: 0.25,
  carga: 0.2,
  reserva: 0.2,
} as const;

function formatFactorPoints(points: number) {
  return Math.round(points).toString();
}

const dialogIconWrapClass =
  "flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--finansee-surface-muted)] text-[var(--finansee-muted)] ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]";
const itemIconWrapClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--finansee-surface-muted)] text-muted-foreground ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]";
const dialogItemCardClass =
  "rounded-[var(--finansee-radius-lg)] border border-[color-mix(in_srgb,var(--finansee-muted)_18%,var(--finansee-border))] bg-[var(--finansee-surface-muted)] p-4";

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
  miscSpentToDate?: number;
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
  miscSpentToDate = 0,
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
        miscSpentToDate,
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
      miscSpentToDate,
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
  miscSpentToDate,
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
          miscSpentToDate={miscSpentToDate}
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
                            <span className="rounded-full bg-[var(--finansee-surface-elevated)] px-2.5 py-1 text-xs font-semibold tabular-nums text-muted-foreground ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]">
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

          <section className="grid gap-3">
            <div className="flex items-center gap-2">
              <ListChecks aria-hidden className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-foreground">Próximos passos</h3>
            </div>
            <div className="grid gap-3">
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
          </section>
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

/** Ritmo de avulsos vs orçamento esperado até hoje → 0–100. */
export function scoreRitmo(params: {
  miscSpentToDate: number;
  availableForMisc: number;
  daysRemaining: number;
  periodDays: number;
}) {
  const periodDays = Math.max(1, params.periodDays);
  const daysRemaining = Math.max(1, Math.min(periodDays, params.daysRemaining));
  const daysElapsed = Math.max(1, periodDays - daysRemaining + 1);
  const miscBudget = Math.max(0, params.miscSpentToDate) + Math.max(0, params.availableForMisc);

  if (miscBudget <= 0) {
    return params.miscSpentToDate > 0 ? 20 : 70;
  }

  if (daysElapsed <= 2 && params.miscSpentToDate <= 0) {
    return 70;
  }

  const expectedSpend = miscBudget * (daysElapsed / periodDays);
  const paceRatio = params.miscSpentToDate / Math.max(expectedSpend, 0.01);

  if (paceRatio <= 1) {
    return clamp01to100(80 + (1 - paceRatio) * 20);
  }
  if (paceRatio <= 1.5) {
    return clamp01to100(80 - ((paceRatio - 1) / 0.5) * 40);
  }

  return clamp01to100(40 - Math.min(40, ((paceRatio - 1.5) / 1) * 40));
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

/** Reserva vs meta configurada (fallback: meses de renda) → 0–100. */
export function scoreReserva(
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
  return `${formatCurrency(reserveTarget.targetAmount)} (${reserveTarget.months} ${
    reserveTarget.months === 1 ? "mês" : "meses"
  } · +${reserveTarget.marginPercent}%)`;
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

function ritmoDetail(miscSpentToDate: number, availableForMisc: number, paceLabel: string) {
  const budget = miscSpentToDate + availableForMisc;
  if (budget <= 0 && miscSpentToDate <= 0) {
    return "Ainda não há orçamento de avulsos mapeado. Cadastre entradas e saídas previstas para calibrar o ritmo.";
  }
  return `${paceLabel} Orçamento avulso restante: ${formatCurrency(Math.max(0, availableForMisc))}.`;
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
  reserveTarget: ReserveTargetProgress | null
) {
  if (reserveAmount <= 0) {
    return "Sem reserva cadastrada, este tópico fica zerado. Comece separando um valor fixo a cada período.";
  }

  if (reserveTarget && reserveTarget.targetAmount > 0) {
    const progress = reserveAmount / reserveTarget.targetAmount;
    if (progress >= 1) {
      return `Você atingiu a meta configurada de ${reserveTargetLabel(reserveTarget)}.`;
    }
    if (progress >= 0.5) {
      return `Reserva em bom caminho. A meta configurada é ${reserveTargetLabel(reserveTarget)}.`;
    }
    return `Reserva abaixo da meta configurada de ${reserveTargetLabel(reserveTarget)}.`;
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
    miscSpentToDate = 0,
    availableForMisc = 0,
    committedOutflows = 0,
    daysRemaining = 1,
    periodDays = 1,
  } = input;

  const folgaScore = scoreFolga(projected, spendableIncome);
  const ritmoScore = scoreRitmo({
    availableForMisc,
    daysRemaining,
    miscSpentToDate,
    periodDays,
  });
  const cargaScore = scoreCarga(committedOutflows, spendableIncome);
  const reservaScore = scoreReserva(reserveAmount, spendableIncome, reserveTargetAmount);

  const income = Math.max(spendableIncome, 0);
  const loadPercent = income > 0 ? (Math.max(0, committedOutflows) / income) * 100 : 0;
  const miscBudget = Math.max(0, miscSpentToDate) + Math.max(0, availableForMisc);
  const daysElapsed = Math.max(1, Math.max(1, periodDays) - Math.max(1, daysRemaining) + 1);
  const expectedSpend = miscBudget > 0 ? miscBudget * (daysElapsed / Math.max(1, periodDays)) : 0;
  const paceRatio = expectedSpend > 0 ? miscSpentToDate / expectedSpend : 0;
  const paceLabel =
    miscBudget <= 0
      ? "Sem orçamento de avulsos definido."
      : paceRatio <= 1
        ? "Você está no ritmo ou abaixo do esperado para os dias decorridos."
        : paceRatio <= 1.5
          ? "O ritmo de avulsos está um pouco acima do esperado."
          : "O ritmo de avulsos está bem acima do esperado para os dias decorridos.";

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
      contribution: ritmoScore * FINANCE_HEALTH_WEIGHTS.ritmo,
      detail: ritmoDetail(miscSpentToDate, availableForMisc, paceLabel),
      icon: ShoppingBag,
      id: "ritmo",
      label: "Gastos avulsos",
      score: ritmoScore,
      value: `${formatCurrency(miscSpentToDate)} gastos · ${formatCurrency(Math.max(0, availableForMisc))} restantes`,
      weight: FINANCE_HEALTH_WEIGHTS.ritmo,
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
      detail: reservaDetail(reserveAmount, spendableIncome, null),
      icon: ShieldCheck,
      id: "reserva",
      label: "Reserva de emergência",
      score: reservaScore,
      value: formatCurrency(reserveAmount),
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
  periodDays,
  miscSpentToDate = 0,
  availableForMisc = 0,
  committedOutflows = 0,
  score,
  label,
  reserveTarget = null,
  topics,
}: {
  projected: number;
  reserveAmount: number;
  spendableIncome: number;
  dailySpendingAllowance?: number;
  daysRemaining?: number;
  periodDays?: number;
  miscSpentToDate?: number;
  availableForMisc?: number;
  committedOutflows?: number;
  score: number;
  label: string;
  reserveTarget?: ReserveTargetProgress | null;
  topics?: FinanceHealthTopic[];
}): { factors: FinanceHealthFactor[]; tips: FinanceHealthTip[] } {
  const resolvedTopics =
    topics ??
    computeFinanceScore({
      availableForMisc,
      committedOutflows,
      daysRemaining,
      miscSpentToDate,
      periodDays,
      projected,
      reserveAmount,
      reserveTargetAmount: reserveTarget?.targetAmount ?? null,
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

  // Prefer richer reserve detail when the configured target object is available.
  if (reserveTarget) {
    const reserveFactor = factors.find((factor) => factor.label === "Reserva de emergência");
    if (reserveFactor) {
      reserveFactor.detail = reservaDetail(reserveAmount, spendableIncome, reserveTarget);
    }
  }

  const tips: FinanceHealthTip[] = [];
  const income = Math.max(spendableIncome, 0);
  const surplusRatio = income > 0 ? projected / income : 0;
  const ritmoTopic = resolvedTopics.find((topic) => topic.id === "ritmo");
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

  if (ritmoTopic && ritmoTopic.score < 60) {
    tips.push({
      description:
        "Os avulsos estão acima do ritmo esperado. Segure extras pelos próximos dias para realinhar a média diária.",
      icon: ShoppingBag,
      title: "Freie o ritmo de avulsos",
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
