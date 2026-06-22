import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/format";
import styles from "./dashboard.module.css";

type CategorySlice = {
  id: string;
  nome: string;
  cor: string;
  gasto: number;
};

type CategoryDonutProps = {
  categories: CategorySlice[];
};

export function CategoryDonut({ categories }: CategoryDonutProps) {
  const slices = categories.filter((category) => category.gasto > 0);

  if (!slices.length) {
    return <div className={styles.empty}>Sem gastos por categoria neste mês.</div>;
  }

  const total = slices.reduce((sum, slice) => sum + slice.gasto, 0);

  return (
    <div className={styles.donutWrap}>
      <div className={styles.donutChart}>
        <ResponsiveContainer height="100%" width="100%">
          <PieChart>
            <Pie
              cx="50%"
              cy="50%"
              data={slices}
              dataKey="gasto"
              innerRadius={58}
              nameKey="nome"
              outerRadius={88}
              paddingAngle={2}
            >
              {slices.map((slice) => (
                <Cell fill={slice.cor} key={slice.id} />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className={styles.legend}>
        {slices.map((slice) => (
          <div className={styles.legendItem} key={slice.id}>
            <span className={styles.legendDot} style={{ background: slice.cor }} />
            <span>
              {slice.nome} ({Math.round((slice.gasto / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
