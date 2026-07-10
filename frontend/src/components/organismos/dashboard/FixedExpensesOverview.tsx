import { useMemo } from "react";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import type { FixedExpense } from "@/types/domain";

type FixedExpensesOverviewProps = {
  expenses: FixedExpense[];
};

function effectiveAmount(expense: FixedExpense) {
  return expense.valor * (1 + Math.abs(expense.margemVariacao) / 100);
}

export function FixedExpensesOverview({ expenses }: FixedExpensesOverviewProps) {
  const shares = useMemo(
    () =>
      buildCategoryShares(
        expenses
          .filter((expense) => expense.ativo)
          .map((expense) => ({
            amount: effectiveAmount(expense),
            categoriaId: expense.categoriaId,
            categoria: expense.categoria,
          }))
      ),
    [expenses]
  );

  return (
    <CategoryDistributionBar
      ariaLabel="Distribuição dos gastos fixos por categoria"
      shares={shares}
    />
  );
}
