import { useEffect, useMemo, useState } from "react";
import { ChartPie, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { CategoryDonut } from "@/components/organismos/dashboard/CategoryDonut";
import { CategoryMultiSelect } from "@/components/moleculas/CategoryMultiSelect";
import { DashboardSectionTitle } from "@/components/moleculas/DashboardSectionTitle";
import { Field } from "@/components/moleculas/FormControls";
import { FilterChips } from "@/components/moleculas/FilterChips";
import {
  EXPENSE_KIND_FILTER_OPTIONS,
  buildExpenseCategorySlices,
  type ExpenseKindFilter,
} from "@/lib/expense-category-slices";
import { formatCurrency } from "@/lib/format";
import { parseLocalDate, toDateInputValue } from "@/lib/form-dates";
import { getMonthRange } from "@/lib/income-receipts";
import { buildPeriodOutflowReceipts } from "@/lib/period-outflows";
import { cn } from "@/lib/utils";
import type {
  Categoria,
  CompraParcelada,
  DespesaFixa,
  Divida,
  Fatura,
  Movimentacao,
} from "@/types/domain";
import dashboardStyles from "@/components/organismos/dashboard/dashboard.module.css";

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function monthFromPeriodStart(periodoInicio?: string | null) {
  const parsed = periodoInicio ? parseLocalDate(periodoInicio) : null;
  if (parsed) {
    return startOfMonth(parsed);
  }

  return startOfMonth(new Date());
}

export function ExpenseCategoryPieCard({
  categories,
  debts,
  fixedExpenses,
  installments,
  invoices,
  periodo,
  plannedInvestmentContribution = 0,
  plannedReserveContribution = 0,
  reserveMovements = [],
  transactions,
}: {
  categories: Categoria[];
  debts: Divida[];
  fixedExpenses: DespesaFixa[];
  installments: CompraParcelada[];
  invoices: Fatura[];
  periodo?: { inicio: string; fim: string; rotulo?: string } | null;
  plannedInvestmentContribution?: number;
  plannedReserveContribution?: number;
  reserveMovements?: import("@/types/domain").MovimentoPatrimonial[];
  transactions: Movimentacao[];
}) {
  const [kind, setKind] = useState<ExpenseKindFilter>("todos");
  const [categoryIds, setCategoryIds] = useState("");
  const [monthCursor, setMonthCursor] = useState(() => monthFromPeriodStart(periodo?.inicio));

  useEffect(() => {
    setMonthCursor(monthFromPeriodStart(periodo?.inicio));
  }, [periodo?.inicio]);

  const monthRange = useMemo(() => getMonthRange(monthCursor), [monthCursor]);
  const monthLabel = monthFormatter.format(monthCursor);

  const receipts = useMemo(
    () =>
      buildPeriodOutflowReceipts({
        debts,
        fixedExpenses,
        installments,
        invoices,
        period: monthRange,
        periodo: {
          inicio: toDateInputValue(monthRange.start),
        },
        plannedInvestmentContribution,
        plannedReserveContribution,
        reserveMovements,
        transactions,
      }),
    [
      debts,
      fixedExpenses,
      installments,
      invoices,
      monthRange,
      plannedInvestmentContribution,
      plannedReserveContribution,
      reserveMovements,
      transactions,
    ]
  );

  const slices = useMemo(
    () => buildExpenseCategorySlices(receipts, { kind, categoryIds }),
    [categoryIds, kind, receipts]
  );

  const total = useMemo(
    () => slices.reduce((sum, slice) => sum + slice.gasto, 0),
    [slices]
  );

  return (
    <article className={dashboardStyles.card} id="expense-category-pie-section">
      <div className={cn(dashboardStyles.cardHeader, dashboardStyles.cardHeaderWithFilters)}>
        <div className={dashboardStyles.cardHeaderMain}>
          <DashboardSectionTitle as="h2" className={dashboardStyles.cardTitle} icon={ChartPie}>
            Gastos por categoria
          </DashboardSectionTitle>
          <span className={dashboardStyles.cardMeta}>
            {monthLabel}
            {total > 0 ? ` · ${formatCurrency(total)}` : ""}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            aria-label="Mês anterior"
            className="size-8"
            onClick={() =>
              setMonthCursor((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))
            }
            size="icon"
            type="button"
            variant="ghost"
          >
            <ChevronLeft size={16} />
          </Button>
          <Button
            aria-label="Próximo mês"
            className="size-8"
            onClick={() =>
              setMonthCursor((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))
            }
            size="icon"
            type="button"
            variant="ghost"
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <div className={dashboardStyles.cardBody}>
        <div className="mb-4 grid min-w-0 gap-3">
          <FilterChips
            aria-label="Filtrar gastos por tipo"
            onChange={setKind}
            options={EXPENSE_KIND_FILTER_OPTIONS}
            value={kind}
          />
          <Field label="Categorias">
            <CategoryMultiSelect
              categories={categories}
              onChange={setCategoryIds}
              placeholder="Todas as categorias"
              value={categoryIds}
            />
          </Field>
        </div>
        <CategoryDonut categories={slices} emptyMessage="Sem gastos para os filtros deste mês." />
      </div>
    </article>
  );
}
