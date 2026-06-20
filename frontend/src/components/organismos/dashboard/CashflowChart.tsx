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
  month: string;
  income: number;
  expense: number;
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
        <BarChart barGap={4} data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--fynix-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis axisLine={false} dataKey="month" tick={{ fill: "var(--fynix-muted)", fontSize: 12 }} tickLine={false} />
          <YAxis
            axisLine={false}
            tick={{ fill: "var(--fynix-muted)", fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value).replace("R$", "R$ ")}
            tickLine={false}
            width={72}
          />
          <Tooltip
            formatter={(value) => formatCurrency(Number(value ?? 0))}
            labelStyle={{ color: "var(--fynix-text)", fontWeight: 600 }}
          />
          <Legend />
          <Bar dataKey="income" fill="var(--fynix-chart-income)" name="Entradas" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expense" fill="var(--fynix-chart-expense)" name="Saídas" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
