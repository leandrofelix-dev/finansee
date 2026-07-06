import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

export type ReserveEvolutionPoint = {
  data: string;
  mes: string;
  saldo: number;
};

type ReserveEvolutionChartProps = {
  data: ReserveEvolutionPoint[];
};

export function ReserveEvolutionChart({ data }: ReserveEvolutionChartProps) {
  if (!data.length) {
    return <div className={styles.empty}>Registre aportes para acompanhar a evolução da reserva.</div>;
  }

  return (
    <div className={styles.chartWrap}>
      <ResponsiveContainer height="100%" width="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="finanseeReserveGradient" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--finansee-gradient-start)" />
              <stop offset="100%" stopColor="var(--finansee-gradient-end)" />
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
          <Line
            dataKey="saldo"
            dot={false}
            name="Saldo"
            stroke="url(#finanseeReserveGradient)"
            strokeWidth={2.5}
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
