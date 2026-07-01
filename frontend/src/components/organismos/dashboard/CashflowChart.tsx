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
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

export type CashflowPoint = {
  mes: string;
  entrada: number;
  saida: number;
};

type CashflowChartProps = {
  data: CashflowPoint[];
};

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
          <Tooltip
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            labelStyle={{ color: "var(--finansee-text)", fontWeight: 600 }}
            contentStyle={{
              background: "var(--finansee-surface-elevated)",
              border: "1px solid var(--finansee-border)",
              borderRadius: "12px",
            }}
          />
          <Legend />
          <Bar dataKey="entrada" fill="url(#finanseeIncomeGradient)" name="Entradas" radius={[999, 999, 0, 0]} />
          <Bar dataKey="saida" fill="url(#finanseeExpenseGradient)" name="Saídas" radius={[999, 999, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
