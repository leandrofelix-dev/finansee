import { parseCategoryIds } from "@/lib/collection-filters";
import { installmentIsFinished } from "@/lib/installment-progress";
import type { PaymentMethod } from "@/lib/payment-method";
import type { InstallmentTimelineItem } from "@/lib/installment-timeline";

export type TimelineFilters = {
  showFinished: boolean;
  paymentMethod: "" | PaymentMethod;
  cardId: string;
  categoryIds: string;
  query: string;
};

export function installmentCategoryId(installment: InstallmentTimelineItem) {
  return installment.categoriaId ?? installment.categoria.id ?? "";
}

function matchesSearch(installment: InstallmentTimelineItem, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return true;
  }

  const haystack = [
    installment.descricao,
    installment.categoria.nome,
    installment.cartao?.nome,
    installment.descricaoFormaPagamento,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return haystack.includes(normalized);
}

export function installmentMatchesTimelineFilters(
  installment: InstallmentTimelineItem,
  filters: TimelineFilters
) {
  if (!filters.showFinished && installmentIsFinished(installment)) {
    return false;
  }

  if (filters.paymentMethod && installment.formaPagamento !== filters.paymentMethod) {
    return false;
  }

  if (filters.cardId && installment.cartaoId !== filters.cardId) {
    return false;
  }

  const selectedCategories = parseCategoryIds(filters.categoryIds);
  if (selectedCategories.length > 0) {
    const categoryId = installmentCategoryId(installment);
    if (!categoryId || !selectedCategories.includes(categoryId)) {
      return false;
    }
  }

  if (!matchesSearch(installment, filters.query)) {
    return false;
  }

  return true;
}

export function timelineFiltersAreActive(filters: TimelineFilters) {
  return Boolean(
    filters.paymentMethod ||
      filters.cardId ||
      filters.categoryIds.trim() ||
      filters.query.trim()
  );
}
