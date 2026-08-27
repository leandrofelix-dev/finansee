import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Banknote, Percent } from "lucide-react";
import { colorGradientStops, colorGradientStyle } from "@/lib/color-gradient";
import { formatCurrency } from "@/lib/format";
import { areValuesHidden } from "@/lib/hide-values";
import { useHideValues } from "@/hooks/useHideValues";
import { CategoryTag } from "@/components/moleculas/TableColumns";
import {
  ChartTooltipContent,
  ChartTooltipMeta,
  ChartTooltipValue,
} from "@/components/organismos/dashboard/ChartTooltip";
import styles from "./dashboard.module.css";

type CategorySlice = {
  id: string;
  nome: string;
  cor: string;
  gasto: number;
};

type CategoryDonutProps = {
  categories: CategorySlice[];
  emptyMessage?: string;
};

function donutGradientId(index: number) {
  return `category-donut-gradient-${index}`;
}

function CategoryDonutTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{ payload: CategorySlice; value?: number }>;
  total: number;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const slice = payload[0].payload;
  const value = Number(payload[0].value ?? slice.gasto ?? 0);
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  const percentLabel = areValuesHidden() ? "••" : String(percent);

  return (
    <ChartTooltipContent>
      <CategoryTag color={slice.cor} name={slice.nome} />
      <ChartTooltipValue icon={Banknote}>{formatCurrency(value)}</ChartTooltipValue>
      <ChartTooltipMeta icon={Percent}>{percentLabel}% do total</ChartTooltipMeta>
    </ChartTooltipContent>
  );
}

export function CategoryDonut({
  categories,
  emptyMessage = "Sem gastos por categoria neste mês.",
}: CategoryDonutProps) {
  const { hidden } = useHideValues();
  const slices = categories.filter((category) => category.gasto > 0);

  if (!slices.length) {
    return <div className={styles.empty}>{emptyMessage}</div>;
  }

  const total = slices.reduce((sum, slice) => sum + slice.gasto, 0);

  return (
    <div className={styles.donutWrap}>
      <div className={styles.donutChart}>
        <ResponsiveContainer height={220} width="100%">
          <PieChart>
            <defs>
              {slices.map((slice, index) => {
                const { from, to } = colorGradientStops(slice.cor);

                return (
                  <linearGradient
                    id={donutGradientId(index)}
                    key={slice.id}
                    x1="0%"
                    x2="100%"
                    y1="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={from} />
                    <stop offset="100%" stopColor={to} />
                  </linearGradient>
                );
              })}
            </defs>
            <Pie
              cornerRadius={6}
              cx="50%"
              cy="50%"
              data={slices}
              dataKey="gasto"
              innerRadius={58}
              nameKey="nome"
              outerRadius={88}
              paddingAngle={3}
              stroke="none"
            >
              {slices.map((slice, index) => (
                <Cell fill={`url(#${donutGradientId(index)})`} key={slice.id} stroke="none" />
              ))}
            </Pie>
            <Tooltip content={<CategoryDonutTooltip total={total} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className={styles.legend}>
        {slices.map((slice) => {
          const percent = Math.round((slice.gasto / total) * 100);

          return (
            <li className={styles.legendItem} key={slice.id}>
              <span className={styles.legendDot} style={colorGradientStyle(slice.cor)} />
              <span className={styles.legendLabel}>{slice.nome}</span>
              <span className={styles.legendPercent}>{hidden ? "••" : percent}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
