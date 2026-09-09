import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, PiggyBank, TrendingUp, Wallet } from "lucide-react";
import { formatCompactCurrency, formatCurrency, formatCurrencyTick } from "@/lib/format";
import {
  ChartTooltipContent,
  ChartTooltipMeta,
  ChartTooltipTitle,
  ChartTooltipValue,
  chartTooltipCursor,
} from "@/components/organismos/dashboard/ChartTooltip";
import type { CoastFireProjectionYear } from "@/types/domain";
import styles from "./dashboard.module.css";

type CoastFireTimelineChartProps = {
  data: CoastFireProjectionYear[];
  coastYear: number | null;
  retirementYear: number | null;
};

function CoastFireTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: CoastFireProjectionYear }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;
  const markers = [
    point.coastFire ? "Coast FIRE" : null,
    point.aposentadoria ? "Aposentadoria" : null,
  ].filter(Boolean);

  return (
    <ChartTooltipContent>
      <ChartTooltipTitle icon={CalendarDays}>
        {point.year} · {point.age} anos
      </ChartTooltipTitle>
      {markers.length ? <ChartTooltipMeta>{markers.join(" · ")}</ChartTooltipMeta> : null}
      <ChartTooltipValue icon={PiggyBank}>{formatCurrency(point.patrimonioFinal)}</ChartTooltipValue>
      <ChartTooltipMeta icon={Wallet}>Aportes no ano: {formatCurrency(point.aportes)}</ChartTooltipMeta>
      <ChartTooltipMeta icon={TrendingUp}>
        Rendimentos no ano: {formatCurrency(point.rendimentos)}
      </ChartTooltipMeta>
    </ChartTooltipContent>
  );
}

export function CoastFireTimelineChart({ data, coastYear, retirementYear }: CoastFireTimelineChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Ajuste as premissas para ver a evolução patrimonial.</div>;
  }

  return (
    <div className={styles.reserveChartWrap}>
      <ResponsiveContainer height="100%" width="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="finanseeCoastFireAreaGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="color-mix(in srgb, var(--finansee-chart-income) 18%, transparent)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--finansee-chart-income) 2%, transparent)" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--finansee-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="year"
            interval="preserveStartEnd"
            minTickGap={28}
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickFormatter={(value: number) => formatCurrencyTick(value)}
            tickLine={false}
            width={72}
          />
          <Tooltip content={<CoastFireTooltip />} cursor={chartTooltipCursor} />
          {coastYear ? (
            <ReferenceLine
              label={{ fill: "var(--finansee-muted)", fontSize: 10, position: "insideTopLeft", value: "Coast FIRE" }}
              stroke="var(--finansee-muted)"
              strokeDasharray="4 4"
              x={coastYear}
            />
          ) : null}
          {retirementYear ? (
            <ReferenceLine
              label={{
                fill: "var(--finansee-muted)",
                fontSize: 10,
                position: "insideTopRight",
                value: "Aposentadoria",
              }}
              stroke="var(--finansee-chart-income)"
              strokeDasharray="4 4"
              x={retirementYear}
            />
          ) : null}
          <Area
            dataKey="patrimonioFinal"
            fill="url(#finanseeCoastFireAreaGradient)"
            stroke="none"
            type="monotone"
          />
          <Line
            activeDot={{ r: 5, strokeWidth: 2, fill: "var(--finansee-surface)", stroke: "var(--finansee-chart-income)" }}
            dataKey="patrimonioFinal"
            dot={false}
            name="Patrimônio"
            stroke="var(--finansee-chart-income)"
            strokeWidth={2.25}
            type="monotone"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function formatMilestoneAmount(value: number) {
  return formatCompactCurrency(value);
}
