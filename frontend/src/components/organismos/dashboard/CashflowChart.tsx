import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import {
  ChartTooltipContent,
  ChartTooltipTitle,
  ChartTooltipValue,
  chartTooltipCursor,
} from "@/components/organismos/dashboard/ChartTooltip";
import tooltipStyles from "@/components/organismos/dashboard/ChartTooltip.module.css";
import styles from "./dashboard.module.css";

export type CashflowPoint = {
  mes: string;
  entrada: number;
  saida: number;
};

type CashflowChartProps = {
  data: CashflowPoint[];
};

function CashflowTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  return (
    <ChartTooltipContent>
      <ChartTooltipTitle icon={CalendarDays}>{label}</ChartTooltipTitle>
      {payload.map((entry) => {
        const isExpense = entry.name === "Saídas";

        return (
          <ChartTooltipValue
            icon={isExpense ? ArrowDownLeft : ArrowUpRight}
            iconClassName={isExpense ? tooltipStyles.iconNegative : tooltipStyles.iconPositive}
            key={entry.name}
            tone={isExpense ? "negative" : "positive"}
          >
            {entry.name}: {formatCurrency(Number(entry.value ?? 0))}
          </ChartTooltipValue>
        );
      })}
    </ChartTooltipContent>
  );
}

export function CashflowChart({ data }: CashflowChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Sem dados de fluxo de caixa ainda.</div>;
  }

  return (
    <div className={styles.chartWrap}>
      <ResponsiveContainer height="100%" width="100%">
        <BarChart barGap={6} data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="finanseeIncomeGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--finansee-gradient-start)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--finansee-gradient-start) 55%, #000000)" />
            </linearGradient>
            <linearGradient id="finanseeExpenseGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--finansee-gradient-end)" />
              <stop offset="100%" stopColor="color-mix(in srgb, var(--finansee-gradient-end) 55%, #000000)" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--finansee-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis axisLine={false} dataKey="mes" tick={{ fill: "var(--finansee-muted)", fontSize: 12 }} tickLine={false} />
          <YAxis
            axisLine={false}
            tick={{ fill: "var(--finansee-muted)", fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value).replace("R$", "R$ ")}
            tickLine={false}
            width={72}
          />
          <Tooltip content={<CashflowTooltip />} cursor={chartTooltipCursor} />
          <Legend />
          <Bar dataKey="entrada" fill="url(#finanseeIncomeGradient)" name="Entradas" radius={[4, 4, 0, 0]} />
          <Bar dataKey="saida" fill="url(#finanseeExpenseGradient)" name="Saídas" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
