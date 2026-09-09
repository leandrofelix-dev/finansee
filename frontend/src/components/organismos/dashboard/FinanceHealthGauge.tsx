import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Gauge } from "lucide-react";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { useHideValues } from "@/hooks/useHideValues";

export const FINANCE_HEALTH_ZONES = [
  { max: 34, label: "Péssimo", color: "var(--finansee-danger-fg)" },
  { max: 57, label: "Ruim", color: "var(--finansee-expense)" },
  { max: 77, label: "Regular", color: "var(--finansee-warning)" },
  { max: 91, label: "Bom", color: "var(--finansee-success)" },
  { max: 100, label: "Excelente", color: "var(--finansee-success)" },
] as const;

export function financeHealthZoneSegments() {
  let previousMax = 0;

  return FINANCE_HEALTH_ZONES.map((zone) => {
    const width = zone.max - previousMax;
    previousMax = zone.max;
    return { ...zone, width };
  });
}

const CX = 100;
const CY = 108;
const R = 78;
const STROKE = 11;
const ANIMATION_MS = 900;

function polar(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy - radius * Math.sin(rad),
  };
}

function arcPath(startAngle: number, endAngle: number, radius = R) {
  const start = polar(CX, CY, radius, startAngle);
  const end = polar(CX, CY, radius, endAngle);
  const sweep = startAngle - endAngle;
  const largeArc = sweep > 180 ? 1 : 0;

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function scoreToAngle(score: number) {
  const clamped = Math.max(0, Math.min(100, score));
  return 180 - (clamped / 100) * 180;
}

function zoneColor(score: number) {
  return FINANCE_HEALTH_ZONES.find((zone) => score <= zone.max)?.color ?? FINANCE_HEALTH_ZONES[0].color;
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3;
}

function prefersReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useAnimatedScore(targetScore: number) {
  const [displayScore, setDisplayScore] = useState(() =>
    prefersReducedMotion() ? Math.max(0, Math.min(100, targetScore)) : 0
  );

  useEffect(() => {
    const clampedTarget = Math.max(0, Math.min(100, targetScore));

    if (prefersReducedMotion()) {
      setDisplayScore(clampedTarget);
      return;
    }

    let frameId = 0;
    const startScore = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / ANIMATION_MS);
      const next = startScore + (clampedTarget - startScore) * easeOutCubic(progress);
      setDisplayScore(next);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setDisplayScore(clampedTarget);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(frameId);
  }, [targetScore]);

  return displayScore;
}

export function getFinanceHealthZoneColor(score: number) {
  return zoneColor(score);
}

type FinanceHealthGaugeProps = {
  score: number;
  label: string;
  className?: string;
};

export function FinanceHealthGauge({ score, label, className }: FinanceHealthGaugeProps) {
  const { hidden } = useHideValues();
  const clampedScore = Math.max(0, Math.min(100, score));
  const animatedScore = useAnimatedScore(hidden ? 0 : clampedScore);
  const needleAngle = scoreToAngle(hidden ? 0 : animatedScore);
  const needleTip = polar(CX, CY, R - STROKE / 2, needleAngle);
  const needleBase = polar(CX, CY, 14, needleAngle);
  const activeColor = hidden ? "var(--finansee-muted)" : zoneColor(animatedScore);
  const displayedScore = hidden ? "••" : String(Math.round(animatedScore));
  const displayedLabel = hidden ? "Oculto" : label;

  let zoneStart = 0;
  const zoneArcs = FINANCE_HEALTH_ZONES.map((zone) => {
    const startAngle = scoreToAngle(zoneStart);
    const endAngle = scoreToAngle(zone.max);
    const path = arcPath(startAngle, endAngle);
    zoneStart = zone.max + 1;
    return { ...zone, path };
  });

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="space-y-0.5 text-center">
        <DashboardSectionTitle
          className="justify-center text-sm font-medium text-muted-foreground"
          icon={Gauge}
        >
          Saúde financeira do período
        </DashboardSectionTitle>
      </div>

      <svg
        aria-label={hidden ? "Saúde financeira oculta" : `Saúde financeira: ${label}, ${clampedScore} de 100`}
        className="mx-auto aspect-[200/156] w-full max-w-[220px]"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        viewBox="0 0 200 156"
      >
        {zoneArcs.map((zone) => (
          <path
            key={zone.label}
            d={zone.path}
            fill="none"
            opacity={0.28}
            stroke={zone.color}
            strokeLinecap="round"
            strokeWidth={STROKE}
          />
        ))}

        {!hidden && animatedScore > 0.05 ? (
          <path
            d={arcPath(180, needleAngle)}
            fill="none"
            stroke={activeColor}
            strokeLinecap="round"
            strokeWidth={STROKE}
          />
        ) : null}

        {hidden ? null : (
          <line
            stroke={activeColor}
            strokeLinecap="round"
            strokeWidth={2}
            x1={needleBase.x}
            x2={needleTip.x}
            y1={needleBase.y}
            y2={needleTip.y}
          />
        )}
        <circle cx={CX} cy={CY} fill="var(--finansee-surface-elevated)" r={10} />
        <circle cx={CX} cy={CY} fill={activeColor} r={5} />

        <text
          className={cn(
            "text-[1.25rem] font-bold",
            hidden ? "fill-muted-foreground" : "fill-foreground"
          )}
          dominantBaseline="middle"
          textAnchor="middle"
          x={CX}
          y={CY + 28}
        >
          {displayedScore}
        </text>
        <text
          className="fill-muted-foreground text-[0.68rem] font-semibold uppercase tracking-wide"
          dominantBaseline="middle"
          textAnchor="middle"
          x={CX}
          y={CY + 44}
        >
          de 100
        </text>
      </svg>

      <div className="space-y-0.5 text-center">
        <span
          className={cn(
            "text-base font-bold tracking-tight",
            hidden && "text-muted-foreground"
          )}
          style={hidden ? undefined : { color: activeColor }}
        >
          {displayedLabel}
        </span>
      </div>

      <div className="flex justify-between px-2 text-[0.68rem] font-medium text-muted-foreground">
        <span>Péssimo</span>
        <span>Excelente</span>
      </div>
    </div>
  );
}
