import { useMemo, useState, type CSSProperties } from "react";
import {
  Activity,
  ArrowUpRight,
  CalendarDays,
  ClipboardList,
  Gauge,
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

export type FinanceHealthTip = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export type FinanceHealthFactor = {
  label: string;
  value: string;
  points: number;
  maxPoints: number;
  detail: string;
  icon: LucideIcon;
};

function formatFactorPoints(points: number) {
  return points.toFixed(2);
}

const dialogIconWrapClass =
  "flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--finansee-surface-muted)] text-[var(--finansee-muted)] ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]";
const itemIconWrapClass =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--finansee-surface-muted)] text-primary ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]";
const dialogItemCardClass =
  "rounded-[var(--finansee-radius-lg)] border border-[color-mix(in_srgb,var(--finansee-muted)_18%,var(--finansee-border))] bg-[var(--finansee-surface-muted)] p-4";

function financeHealthScoreBadgeStyle(score: number): CSSProperties {
  const color = getFinanceHealthZoneColor(score);

  return {
    backgroundColor: `color-mix(in srgb, ${color} 14%, var(--finansee-surface-elevated))`,
    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 38%, transparent)`,
    color,
  };
}

type FinanceScoreContext = {
  score: number;
  label: string;
  periodLabel?: string;
  projected: number;
  reserveAmount: number;
  spendableIncome: number;
  dailySpendingAllowance?: number;
  periodDays?: number;
  reserveTarget?: ReserveTargetProgress | null;
};

type FinanceScoreProps = FinanceScoreContext;

export function FinanceScoreContent({
  score,
  label,
  periodLabel,
  projected,
  reserveAmount,
  spendableIncome,
  dailySpendingAllowance = 0,
  periodDays,
  reserveTarget = null,
}: FinanceScoreProps) {
  const [showDetails, setShowDetails] = useState(false);
  const advice = useMemo(
    () =>
      buildFinanceHealthAdvice({
        dailySpendingAllowance,
        label,
        periodDays,
        projected,
        reserveAmount,
        reserveTarget,
        score,
        spendableIncome,
      }),
    [
      dailySpendingAllowance,
      label,
      periodDays,
      projected,
      reserveAmount,
      reserveTarget,
      score,
      spendableIncome,
    ]
  );

  return (
    <>
      <div className="grid gap-2">
        <FinanceHealthGauge label={label} score={score} />
        <button
          className="inline-flex items-center justify-center gap-1.5 pt-3 text-xs font-medium text-primary"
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
  periodDays,
  reserveTarget = null,
}: FinanceScoreProps) {
  return (
    <Card className="rounded-[var(--finansee-radius-lg)]">
      <CardContent className="p-5">
        <FinanceScoreContent
          dailySpendingAllowance={dailySpendingAllowance}
          label={label}
          periodDays={periodDays}
          periodLabel={periodLabel}
          projected={projected}
          reserveAmount={reserveAmount}
          reserveTarget={reserveTarget}
          score={score}
          spendableIncome={spendableIncome}
        />
      </CardContent>
    </Card>
  );
}

function FinanceHealthDetailDialog({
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
                    <CalendarDays aria-hidden className="size-3.5 shrink-0 text-primary" />
                    <span>Período {periodLabel}</span>
                  </span>
                ) : null}
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                  style={financeHealthScoreBadgeStyle(score)}
                >
                  {score}/100 · {label}
                </span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-5 px-6 py-5">
          <section className="grid gap-3">
            <div className="flex items-center gap-2">
              <Activity aria-hidden className="size-4 text-primary" />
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
                          <span className="shrink-0 rounded-full bg-[var(--finansee-surface-elevated)] px-2.5 py-1 text-xs font-semibold tabular-nums text-muted-foreground ring-1 ring-[color-mix(in_srgb,var(--finansee-border)_82%,var(--finansee-muted)_18%)]">
                            {formatFactorPoints(factor.points)}/{factor.maxPoints} pts
                          </span>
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
              <ListChecks aria-hidden className="size-4 text-primary" />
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

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/** 0–55 pts from projected surplus relative to period income. */
function projectionPoints(projected: number, spendableIncome: number) {
  const income = Math.max(spendableIncome, 1);

  if (projected < 0) {
    const deficitRatio = Math.min(1.5, Math.abs(projected) / income);
    return Math.max(0, 20 - deficitRatio * 45);
  }

  if (spendableIncome <= 0) {
    return 35;
  }

  const ratio = projected / spendableIncome;

  if (ratio < 0.08) {
    return 28 + ratio * 175;
  }
  if (ratio < 0.18) {
    return 42 + (ratio - 0.08) * 80;
  }
  if (ratio < 0.3) {
    return 50 + (ratio - 0.18) * 42;
  }

  return Math.min(55, 55 + (ratio - 0.3) * 25);
}

/** 0–45 pts from emergency reserve relative to period income. */
function reservePoints(reserveAmount: number, spendableIncome: number) {
  if (reserveAmount <= 0) {
    return 0;
  }

  if (spendableIncome <= 0) {
    if (reserveAmount >= 30000) return 45;
    if (reserveAmount >= 18000) return 35;
    if (reserveAmount >= 10000) return 24;
    if (reserveAmount >= 5000) return 14;
    return 6;
  }

  const monthsOfIncome = reserveAmount / spendableIncome;

  if (monthsOfIncome >= 12) return 45;
  if (monthsOfIncome >= 6) return 38;
  if (monthsOfIncome >= 3) return 28;
  if (monthsOfIncome >= 1) return 18;
  if (monthsOfIncome >= 0.5) return 10;
  return 5;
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

function projectionFactorDetail(projected: number, spendableIncome: number) {
  if (projected < 0) {
    return "Com projeção negativa, a nota cai bastante. Priorize cortar saídas ou aumentar entradas ainda neste período.";
  }

  if (spendableIncome <= 0) {
    return "Sem renda prevista no período, a projeção positiva ajuda, mas vale revisar se todas as entradas estão cadastradas.";
  }

  const ratio = projected / spendableIncome;

  if (ratio < 0.08) {
    return "A sobra ao fim do período está apertada em relação à renda. Pequenos ajustes já melhoram bastante a nota.";
  }

  if (ratio < 0.18) {
    return "Há margem, mas ainda dá para crescer guardando mais ao fim do período.";
  }

  return "Boa folga projetada para o período. Manter essa sobra consistente sustenta notas mais altas.";
}

function reserveTargetLabel(reserveTarget: ReserveTargetProgress) {
  return `${formatCurrency(reserveTarget.targetAmount)} (${reserveTarget.months} ${
    reserveTarget.months === 1 ? "mês" : "meses"
  } · +${reserveTarget.marginPercent}%)`;
}

function reserveFactorDetail(
  reserveAmount: number,
  spendableIncome: number,
  projected: number,
  reserveTarget: ReserveTargetProgress | null
) {
  if (reserveAmount <= 0) {
    return "Sem reserva cadastrada, você perde até 45 pontos. Comece separando um valor fixo a cada período.";
  }

  if (projected < 0) {
    return "Com projeção negativa, a reserva conta menos na nota — mas continua essencial para absorver imprevistos.";
  }

  if (reserveTarget && reserveTarget.targetAmount > 0) {
    const progress = reserveAmount / reserveTarget.targetAmount;
    if (progress >= 1) {
      return `Você atingiu a meta configurada de ${reserveTargetLabel(reserveTarget)}. Isso sustenta notas altas mesmo em períodos mais apertados.`;
    }
    if (progress >= 0.5) {
      return `Reserva em bom caminho. A meta configurada é ${reserveTargetLabel(reserveTarget)}.`;
    }
    return `Reserva abaixo da meta configurada de ${reserveTargetLabel(reserveTarget)}.`;
  }

  if (spendableIncome <= 0) {
    return "Sua reserva já contribui para a nota. Configure a meta da reserva no perfil para calibrar melhor o acompanhamento.";
  }

  const months = reserveAmount / spendableIncome;

  if (months >= 6) {
    return "Reserva sólida em relação à renda do período. Isso sustenta notas altas mesmo em meses mais apertados.";
  }

  if (months >= 3) {
    return "Reserva em bom caminho. Configure ou revise a meta da reserva no perfil para acompanhar o progresso.";
  }

  return "Reserva abaixo do ideal. Configure a meta da reserva no perfil e fortaleça os aportes.";
}

export function buildFinanceHealthAdvice({
  projected,
  reserveAmount,
  spendableIncome,
  dailySpendingAllowance = 0,
  periodDays,
  score,
  label,
  reserveTarget = null,
}: {
  projected: number;
  reserveAmount: number;
  spendableIncome: number;
  dailySpendingAllowance?: number;
  periodDays?: number;
  score: number;
  label: string;
  reserveTarget?: ReserveTargetProgress | null;
}): { factors: FinanceHealthFactor[]; tips: FinanceHealthTip[] } {
  const projectionScore = projectionPoints(projected, spendableIncome);
  const rawReserveScore = reservePoints(reserveAmount, spendableIncome);
  const reserveScore =
    projected < 0 ? Math.round(rawReserveScore * 0.25) : rawReserveScore;

  const factors: FinanceHealthFactor[] = [
    {
      detail: projectionFactorDetail(projected, spendableIncome),
      icon: TrendingUp,
      label: "Projeção ao fim do período",
      maxPoints: 55,
      points: projectionScore,
      value: formatCurrency(projected),
    },
    {
      detail: reserveFactorDetail(reserveAmount, spendableIncome, projected, reserveTarget),
      icon: ShieldCheck,
      label: "Reserva de emergência",
      maxPoints: 45,
      points: reserveScore,
      value: formatCurrency(reserveAmount),
    },
  ];

  const tips: FinanceHealthTip[] = [];
  const income = Math.max(spendableIncome, 0);
  const surplusRatio = income > 0 ? projected / income : 0;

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

  if (dailySpendingAllowance > 0 && periodDays) {
    tips.push({
      description: `Depois de fixos, faturas e parcelas em dinheiro, tente não passar de ${formatCurrency(dailySpendingAllowance)} por dia em gastos extras nos ${periodDays} dias do período.`,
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

export function computeFinanceScore(
  projected: number,
  reserveAmount: number,
  spendableIncome: number
): { score: number; label: string; hint: string } {
  const projection = projectionPoints(projected, spendableIncome);
  const reserve =
    projected < 0
      ? Math.round(reservePoints(reserveAmount, spendableIncome) * 0.25)
      : reservePoints(reserveAmount, spendableIncome);

  let score = clampScore(projection + reserve);

  if (projected < 0) {
    score = Math.min(score, 48);
  }

  return {
    score,
    label: scoreLabel(score),
    hint: scoreHint(projected, reserveAmount, spendableIncome),
  };
}
