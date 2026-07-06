import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, PiggyBank, ReceiptText } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  ChartTooltipContent,
  ChartTooltipMeta,
  ChartTooltipTitle,
  ChartTooltipValue,
  chartTooltipCursor,
} from "@/components/organismos/dashboard/ChartTooltip";
import tooltipStyles from "@/components/organismos/dashboard/ChartTooltip.module.css";
import type { ReserveEvolutionPoint } from "@/types/domain";
import styles from "./dashboard.module.css";

type ReserveEvolutionChartProps = {
  data: ReserveEvolutionPoint[];
};

function formatVariation(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatCurrency(value)}`;
}

function ReserveEvolutionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ReserveEvolutionPoint }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;
  const variationIcon = point.variacao === undefined ? undefined : point.variacao < 0 ? ArrowDownLeft : ArrowUpRight;
  const isNegativeVariation = point.variacao !== undefined && point.variacao < 0;
  const isPositiveVariation = point.variacao !== undefined && point.variacao > 0;

  return (
    <ChartTooltipContent>
      <ChartTooltipTitle icon={CalendarDays}>{formatDate(point.data)}</ChartTooltipTitle>
      {point.label ? <ChartTooltipMeta icon={ReceiptText}>{point.label}</ChartTooltipMeta> : null}
      <ChartTooltipValue icon={PiggyBank}>{formatCurrency(point.saldo)}</ChartTooltipValue>
      {point.variacao !== undefined ? (
        <ChartTooltipMeta
          icon={variationIcon}
          iconClassName={isNegativeVariation ? tooltipStyles.iconNegative : tooltipStyles.iconPositive}
          strong
          tone={isNegativeVariation ? "negative" : isPositiveVariation ? "positive" : "default"}
        >
          Variação: {formatVariation(point.variacao)}
        </ChartTooltipMeta>
      ) : null}
    </ChartTooltipContent>
  );
}

export function ReserveEvolutionChart({ data }: ReserveEvolutionChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Registre aportes para acompanhar a evolução da reserva.</div>;
  }

  return (
    <div className={styles.reserveChartWrap}>
      <ResponsiveContainer height="100%" width="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="finanseeReserveGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--finansee-gradient-start)" />
              <stop offset="100%" stopColor="var(--finansee-gradient-end)" />
            </linearGradient>
            <linearGradient id="finanseeReserveAreaGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="color-mix(in srgb, var(--finansee-gradient-start) 28%, transparent)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--finansee-gradient-end) 4%, transparent)" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--finansee-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            axisLine={false}
            dataKey="mes"
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickFormatter={(value) => formatCurrency(value).replace("R$", "R$ ")}
            tickLine={false}
            width={80}
          />
          <Tooltip content={<ReserveEvolutionTooltip />} cursor={chartTooltipCursor} />
          <Area
            dataKey="saldo"
            fill="url(#finanseeReserveAreaGradient)"
            stroke="none"
            type="monotone"
          />
          <Line
            activeDot={{ r: 5, strokeWidth: 2, fill: "var(--finansee-surface)" }}
            dataKey="saldo"
            dot={{ fill: "var(--finansee-gradient-start)", r: 3, strokeWidth: 0 }}
            name="Saldo"
            stroke="url(#finanseeReserveGradient)"
            strokeWidth={2.5}
            type="monotone"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
