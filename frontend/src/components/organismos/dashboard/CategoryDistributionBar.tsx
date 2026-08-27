import { colorGradientStyle } from "@/lib/color-gradient";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import styles from "./CategoryDistributionBar.module.css";

export type CategoryDistributionShare = {
  id: string;
  nome: string;
  cor: string;
  amount: number;
  percent: number;
};

type CategoryDistributionBarProps = {
  shares: CategoryDistributionShare[];
  ariaLabel?: string;
};

export function buildCategoryShares(
  items: Array<{
    amount: number;
    categoriaId?: string | null;
    categoria?: { id?: string; nome?: string; cor?: string } | null;
  }>
): CategoryDistributionShare[] {
  const totals = new Map<string, { id: string; nome: string; cor: string; amount: number }>();

  for (const item of items) {
    if (item.amount <= 0) continue;
    const key = item.categoriaId || item.categoria?.id || "sem-categoria";
    const existing = totals.get(key);
    if (existing) {
      existing.amount += item.amount;
      continue;
    }
    totals.set(key, {
      id: key,
      nome: item.categoria?.nome ?? "Sem categoria",
      cor: item.categoria?.cor || "#64748b",
      amount: item.amount,
    });
  }

  const total = [...totals.values()].reduce((sum, entry) => sum + entry.amount, 0);
  if (total <= 0) return [];

  return [...totals.values()]
    .sort((left, right) => right.amount - left.amount)
    .map((entry) => ({
      ...entry,
      percent: (entry.amount / total) * 100,
    }));
}

export function CategoryDistributionBar({
  shares,
  ariaLabel = "Distribuição por categoria",
}: CategoryDistributionBarProps) {
  if (shares.length === 0) {
    return null;
  }

  return (
    <section aria-label={ariaLabel} className={styles.root}>
      <div
        aria-label={shares
          .map(
            (share) =>
              `${share.nome}: ${formatCurrency(share.amount)} (${share.percent.toFixed(1)}%)`
          )
          .join(", ")}
        className={styles.categoryBar}
        role="img"
      >
        {shares.map((share) => (
          <div
            key={share.id}
            className={cn(styles.categorySegment, "finansee-progress-fill")}
            style={{
              width: `${share.percent}%`,
              ...colorGradientStyle(share.cor),
            }}
            title={`${share.nome}: ${formatCurrency(share.amount)} (${share.percent.toFixed(1)}%)`}
          />
        ))}
      </div>

      <ul className={styles.legend}>
        {shares.map((share) => {
          const percentLabel = share.percent.toFixed(share.percent >= 10 ? 0 : 1);
          const detail = `${share.nome}: ${percentLabel}% · ${formatCurrency(share.amount)}`;

          return (
            <li
              key={share.id}
              className={styles.legendItem}
              style={{ width: `${share.percent}%` }}
              title={detail}
            >
              <span
                aria-hidden
                className={styles.legendSwatch}
                style={colorGradientStyle(share.cor)}
              />
              <span className={styles.legendName}>{share.nome}</span>
              <span className={styles.legendMeta}>
                {percentLabel}% · {formatCurrency(share.amount)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
