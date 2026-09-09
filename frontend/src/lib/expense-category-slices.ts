import { parseCategoryIds } from "@/lib/collection-filters";
import {
  PERIOD_OUTFLOW_KIND_LABEL,
  type PeriodOutflowKind,
  type PeriodOutflowReceipt,
} from "@/lib/period-outflows";

export type ExpenseKindFilter = "todos" | PeriodOutflowKind;

export type ExpenseCategorySlice = {
  id: string;
  nome: string;
  cor: string;
  gasto: number;
};

const PERIOD_OUTFLOW_SECTION_TITLE_SHORT: Record<PeriodOutflowKind, string> = {
  fixo: "Fixos",
  parcela: "Parcelas",
  divida: "Dívidas",
  fatura: "Faturas",
  avulso: "Avulsos",
  aporte: "Aportes",
};

export const EXPENSE_KIND_FILTER_OPTIONS: Array<{ id: ExpenseKindFilter; label: string }> = [
  { id: "todos", label: "Todos" },
  { id: "fixo", label: PERIOD_OUTFLOW_SECTION_TITLE_SHORT.fixo },
  { id: "parcela", label: PERIOD_OUTFLOW_SECTION_TITLE_SHORT.parcela },
  { id: "avulso", label: PERIOD_OUTFLOW_SECTION_TITLE_SHORT.avulso },
  { id: "aporte", label: PERIOD_OUTFLOW_SECTION_TITLE_SHORT.aporte },
];

const UNCATEGORIZED_ID = "__uncategorized__";
const INVOICE_SLICE_ID = "__faturas__";

function receiptSliceMeta(receipt: PeriodOutflowReceipt) {
  if (receipt.kind === "fatura") {
    return {
      id: INVOICE_SLICE_ID,
      nome: receipt.categoriaNome?.trim() || "Faturas",
      cor: receipt.categoriaCor?.trim() || "#6366f1",
    };
  }

  const categoriaId = receipt.categoriaId?.trim();
  const categoriaNome = receipt.categoriaNome?.trim();
  if (categoriaId) {
    return {
      id: categoriaId,
      nome: categoriaNome || "Categoria",
      cor: receipt.categoriaCor?.trim() || "#8e8e93",
    };
  }

  if (categoriaNome) {
    return {
      id: `name:${categoriaNome.toLowerCase()}`,
      nome: categoriaNome,
      cor: receipt.categoriaCor?.trim() || "#8e8e93",
    };
  }

  return {
    id: UNCATEGORIZED_ID,
    nome: "Sem categoria",
    cor: "#8e8e93",
  };
}

export function filterExpenseReceipts(
  receipts: PeriodOutflowReceipt[],
  {
    kind = "todos",
    categoryIds = "",
  }: {
    kind?: ExpenseKindFilter;
    categoryIds?: string;
  } = {}
) {
  const selectedCategories = parseCategoryIds(categoryIds);
  const hasCategoryFilter = selectedCategories.length > 0;

  return receipts.filter((receipt) => {
    if (kind !== "todos" && receipt.kind !== kind) {
      return false;
    }

    if (!hasCategoryFilter) {
      return true;
    }

    const slice = receiptSliceMeta(receipt);
    if (slice.id === INVOICE_SLICE_ID || slice.id === UNCATEGORIZED_ID) {
      return false;
    }

    return selectedCategories.includes(slice.id);
  });
}

export function buildExpenseCategorySlices(
  receipts: PeriodOutflowReceipt[],
  filters?: {
    kind?: ExpenseKindFilter;
    categoryIds?: string;
  }
): ExpenseCategorySlice[] {
  const filtered = filterExpenseReceipts(receipts, filters);
  const byCategory = new Map<string, ExpenseCategorySlice>();

  for (const receipt of filtered) {
    if (receipt.amount <= 0) {
      continue;
    }

    const meta = receiptSliceMeta(receipt);
    const current = byCategory.get(meta.id);
    if (current) {
      current.gasto += receipt.amount;
      continue;
    }

    byCategory.set(meta.id, {
      id: meta.id,
      nome: meta.nome,
      cor: meta.cor,
      gasto: receipt.amount,
    });
  }

  return [...byCategory.values()].sort(
    (left, right) =>
      right.gasto - left.gasto || left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" })
  );
}

export function expenseKindFilterLabel(kind: ExpenseKindFilter) {
  if (kind === "todos") {
    return "Todos os tipos";
  }

  return PERIOD_OUTFLOW_KIND_LABEL[kind];
}
