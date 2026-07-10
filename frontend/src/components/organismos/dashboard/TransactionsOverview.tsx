import { useMemo } from "react";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import type { Transaction } from "@/types/domain";

type TransactionsOverviewProps = {
  transactions: Transaction[];
};

export function TransactionsOverview({ transactions }: TransactionsOverviewProps) {
  const shares = useMemo(
    () =>
      buildCategoryShares(
        transactions.map((transaction) => ({
          amount: Math.abs(transaction.valor),
          categoriaId: transaction.categoriaId,
          categoria: transaction.categoria,
        }))
      ),
    [transactions]
  );

  return (
    <CategoryDistributionBar
      ariaLabel="Distribuição dos gastos avulsos por categoria"
      shares={shares}
    />
  );
}
