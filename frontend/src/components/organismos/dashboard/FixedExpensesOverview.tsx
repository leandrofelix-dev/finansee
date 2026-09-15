import { useMemo } from "react";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import type { FixedExpense } from "@/types/domain";

type FixedExpensesOverviewProps = {
  expenses: FixedExpense[];
  periodAmounts?: Map<string, number>;
};

function effectiveAmount(expense: FixedExpense) {
  return expense.valor * (1 + Math.abs(expense.margemVariacao) / 100);
}

export function FixedExpensesOverview({ expenses, periodAmounts }: FixedExpensesOverviewProps) {
  const shares = useMemo(
    () =>
      buildCategoryShares(
        expenses
          .filter((expense) => expense.ativo)
          .map((expense) => ({
            amount: periodAmounts?.get(expense.id) ?? effectiveAmount(expense),
            categoriaId: expense.categoriaId,
            categoria: expense.categoria,
          }))
          .filter((item) => item.amount > 0)
      ),
    [expenses, periodAmounts]
  );

  return (
    <CategoryDistributionBar
      ariaLabel="Distribuição dos gastos fixos por categoria"
      shares={shares}
    />
  );
}
