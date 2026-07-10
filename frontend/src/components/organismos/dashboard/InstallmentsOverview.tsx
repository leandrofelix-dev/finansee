import { useMemo } from "react";
import {
  buildCategoryShares,
  CategoryDistributionBar,
} from "@/components/organismos/dashboard/CategoryDistributionBar";
import { getInstallmentProgress } from "@/lib/installment-progress";
import { moneyAmount } from "@/lib/money";
import type { Installment } from "@/types/domain";

type InstallmentsOverviewProps = {
  installments: Installment[];
};

function remainingAmount(installment: Installment) {
  const { remaining } = getInstallmentProgress(installment);
  return moneyAmount(installment.valorParcela) * remaining;
}

export function InstallmentsOverview({ installments }: InstallmentsOverviewProps) {
  const shares = useMemo(
    () =>
      buildCategoryShares(
        installments.map((installment) => ({
          amount: remainingAmount(installment),
          categoriaId: installment.categoriaId,
          categoria: installment.categoria,
        }))
      ),
    [installments]
  );

  return (
    <CategoryDistributionBar
      ariaLabel="Distribuição dos parcelamentos por categoria"
      shares={shares}
    />
  );
}
