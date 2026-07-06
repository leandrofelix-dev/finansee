import { cn } from "@/lib/utils";
import { Gauge } from "lucide-react";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";

const GAUGE_ZONES = [
  { max: 34, label: "Péssimo", color: "var(--finansee-danger-fg)" },
  { max: 57, label: "Ruim", color: "var(--finansee-expense)" },
  { max: 77, label: "Regular", color: "var(--finansee-warning)" },
  { max: 91, label: "Bom", color: "var(--finansee-gradient-start)" },
  { max: 100, label: "Excelente", color: "var(--finansee-success)" },
] as const;

const CX = 100;
const CY = 108;
const R = 78;
const STROKE = 11;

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
  return GAUGE_ZONES.find((zone) => score <= zone.max)?.color ?? GAUGE_ZONES[0].color;
}

export function getFinanceHealthZoneColor(score: number) {
  return zoneColor(score);
}

type FinanceHealthGaugeProps = {
  score: number;
  label: string;
  periodLabel?: string;
  className?: string;
};

export function FinanceHealthGauge({ score, label, periodLabel, className }: FinanceHealthGaugeProps) {
  const clampedScore = Math.max(0, Math.min(100, score));
  const needleAngle = scoreToAngle(clampedScore);
  const needleTip = polar(CX, CY, R - STROKE / 2, needleAngle);
  const needleBase = polar(CX, CY, 14, needleAngle);
  const activeColor = zoneColor(clampedScore);

  let zoneStart = 0;
  const zoneArcs = GAUGE_ZONES.map((zone) => {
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
        {periodLabel ? (
          <div className="text-xs text-muted-foreground/80">{periodLabel}</div>
        ) : null}
      </div>

      <svg
        aria-label={`Saúde financeira: ${label}, ${clampedScore} de 100`}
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

        <path
          d={arcPath(180, needleAngle)}
          fill="none"
          stroke={activeColor}
          strokeLinecap="round"
          strokeWidth={STROKE}
        />

        <line
          stroke={activeColor}
          strokeLinecap="round"
          strokeWidth={2}
          x1={needleBase.x}
          x2={needleTip.x}
          y1={needleBase.y}
          y2={needleTip.y}
        />
        <circle cx={CX} cy={CY} fill="var(--finansee-surface-elevated)" r={10} />
        <circle cx={CX} cy={CY} fill={activeColor} r={5} />

        <text
          className="fill-foreground text-[1.25rem] font-bold"
          dominantBaseline="middle"
          textAnchor="middle"
          x={CX}
          y={CY + 28}
        >
          {clampedScore}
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
        <span className="text-base font-bold tracking-tight" style={{ color: activeColor }}>
          {label}
        </span>
      </div>

      <div className="flex justify-between px-2 text-[0.68rem] font-medium text-muted-foreground/70">
        <span>Péssimo</span>
        <span>Excelente</span>
      </div>
    </div>
  );
}
