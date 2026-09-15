import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { formatCurrency, formatCurrencyTick } from "@/lib/format";
import {
  ChartTooltipContent,
  ChartTooltipTitle,
  ChartTooltipValue,
  chartTooltipCursor,
} from "@/components/organismos/dashboard/ChartTooltip";
import type { InvestmentPositionSummary } from "@/types/domain";
import styles from "./dashboard.module.css";

type InvestmentsCompositionChartProps = {
  data: InvestmentPositionSummary[];
};

function InvestmentsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: InvestmentPositionSummary }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const position = payload[0].payload;

  return (
    <ChartTooltipContent>
      <ChartTooltipTitle icon={TrendingUp}>{position.descricao}</ChartTooltipTitle>
      <ChartTooltipValue icon={TrendingUp}>{formatCurrency(position.valor)}</ChartTooltipValue>
    </ChartTooltipContent>
  );
}

function chartHeight(itemCount: number) {
  return Math.max(240, Math.min(420, itemCount * 52 + 48));
}

export function InvestmentsCompositionChart({ data }: InvestmentsCompositionChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Cadastre investimentos para acompanhar a composição do patrimônio.</div>;
  }

  return (
    <div className={styles.investmentsChartWrap} style={{ height: chartHeight(data.length) }}>
      <ResponsiveContainer height="100%" width="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="finanseeInvestmentsGradient" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--finansee-chart-income)" />
              <stop
                offset="100%"
                stopColor="color-mix(in srgb, var(--finansee-chart-income) 42%, var(--finansee-chart-reserve))"
              />
            </linearGradient>
          </defs>
          <CartesianGrid horizontal={false} stroke="var(--finansee-border)" strokeDasharray="3 3" />
          <XAxis
            axisLine={false}
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickFormatter={formatCurrencyTick}
            tickLine={false}
            type="number"
          />
          <YAxis
            axisLine={false}
            dataKey="descricao"
            tick={{ fill: "var(--finansee-muted)", fontSize: 11 }}
            tickLine={false}
            type="category"
            width={132}
          />
          <Tooltip content={<InvestmentsTooltip />} cursor={chartTooltipCursor} />
          <Bar
            dataKey="valor"
            fill="url(#finanseeInvestmentsGradient)"
            maxBarSize={28}
            name="Valor"
            radius={[0, 6, 6, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
