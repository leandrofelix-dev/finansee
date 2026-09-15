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
import { Banknote, CalendarDays, CreditCard, Layers } from "lucide-react";
import { formatCurrency, formatCurrencyTick, formatMonthYear } from "@/lib/format";
import type { InvoiceEvolutionPoint } from "@/lib/invoice-evolution";
import {
  ChartTooltipContent,
  ChartTooltipMeta,
  ChartTooltipTitle,
  ChartTooltipValue,
  chartTooltipCursor,
} from "@/components/organismos/dashboard/ChartTooltip";
import styles from "./dashboard.module.css";

type InvoiceEvolutionChartProps = {
  currentInvoiceMonth?: { mes: number; ano: number } | null;
  data: InvoiceEvolutionPoint[];
};

function InvoiceEvolutionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: InvoiceEvolutionPoint }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;

  return (
    <ChartTooltipContent>
      <ChartTooltipTitle icon={CalendarDays}>{point.mes}</ChartTooltipTitle>
      <ChartTooltipMeta icon={Layers}>
        {point.count} fatura{point.count === 1 ? "" : "s"}
      </ChartTooltipMeta>
      <ChartTooltipValue icon={Banknote}>{formatCurrency(point.total)}</ChartTooltipValue>
      {point.esperado !== point.total ? (
        <ChartTooltipMeta icon={CreditCard}>Esperado: {formatCurrency(point.esperado)}</ChartTooltipMeta>
      ) : null}
    </ChartTooltipContent>
  );
}

export function InvoiceEvolutionChart({ currentInvoiceMonth, data }: InvoiceEvolutionChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Cadastre faturas para acompanhar a evolução dos cartões.</div>;
  }

  const currentMonthLabel = currentInvoiceMonth
    ? formatMonthYear(currentInvoiceMonth.mes, currentInvoiceMonth.ano)
    : null;
  const hasCurrentMonth = Boolean(
    currentMonthLabel && data.some((point) => point.mes === currentMonthLabel)
  );

  const seriesColor = "color-mix(in srgb, var(--finansee-accent) 48%, var(--finansee-muted-soft, var(--finansee-muted)))";

  return (
    <div className={styles.reserveChartWrap}>
      <ResponsiveContainer height="100%" width="100%">
        <ComposedChart data={data} margin={{ top: 18, right: 12, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="finanseeInvoiceAreaGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="color-mix(in srgb, var(--finansee-accent) 28%, transparent)" />
              <stop offset="55%" stopColor="color-mix(in srgb, var(--finansee-accent) 10%, transparent)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--finansee-accent) 2%, transparent)" />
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
            tickFormatter={formatCurrencyTick}
            tickLine={false}
            width={80}
          />
          <Tooltip content={<InvoiceEvolutionTooltip />} cursor={chartTooltipCursor} />
          {hasCurrentMonth && currentMonthLabel ? (
            <ReferenceLine
              ifOverflow="extendDomain"
              label={{
                value: "Atual",
                position: "insideTopRight",
                fill: seriesColor,
                fontSize: 11,
                fontWeight: 600,
              }}
              stroke={seriesColor}
              strokeDasharray="4 4"
              strokeWidth={1.5}
              x={currentMonthLabel}
            />
          ) : null}
          <Area dataKey="total" fill="url(#finanseeInvoiceAreaGradient)" stroke="none" type="monotone" />
          <Line
            activeDot={{ r: 5, strokeWidth: 2, fill: "var(--finansee-surface)", stroke: seriesColor }}
            dataKey="esperado"
            dot={false}
            name="Esperado"
            stroke={seriesColor}
            strokeDasharray="4 4"
            strokeOpacity={0.55}
            strokeWidth={1.75}
            type="monotone"
          />
          <Line
            activeDot={{
              r: 5,
              strokeWidth: 2,
              fill: "var(--finansee-surface)",
              stroke: seriesColor,
            }}
            dataKey="total"
            dot={{ fill: seriesColor, r: 3, strokeWidth: 0 }}
            name="Valor"
            stroke={seriesColor}
            strokeWidth={2.25}
            type="monotone"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
