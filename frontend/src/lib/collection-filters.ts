import type { CrudResourceKey } from "@/lib/hateoas-helpers";

export type ResourceFilters = {
  q: string;
  categoryId: string;
  cardId: string;
  type: string;
  status: string;
  active: string;
  month: string;
};

export const emptyResourceFilters: ResourceFilters = {
  q: "",
  categoryId: "",
  cardId: "",
  type: "",
  status: "",
  active: "",
  month: "",
};

export function filtersToQuery(resource: CrudResourceKey, filters: ResourceFilters) {
  const query: Record<string, string> = {};
  const q = filters.q.trim();

  if (q) query.q = q;
  if (filters.categoryId.trim()) query.categoryId = filters.categoryId.trim();
  if (filters.cardId) query.cardId = filters.cardId;
  if (filters.type) query.type = filters.type;
  if (filters.status) query.status = filters.status;
  if (filters.active) query.active = filters.active;
  if (resource === "transactions") {
    query.miscOnly = "true";
    if (filters.month) query.month = filters.month;
  }

  return query;
}

export function parseCategoryIds(categoryId: string) {
  return categoryId
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export function joinCategoryIds(categoryIds: string[]) {
  return categoryIds.join(",");
}

export function filtersAreActive(filters: ResourceFilters) {
  return Object.values(filters).some(Boolean);
}

export function filtersAreEqual(left: ResourceFilters, right: ResourceFilters) {
  return (Object.keys(emptyResourceFilters) as Array<keyof ResourceFilters>).every(
    (key) => left[key] === right[key]
  );
}

export function filterResetKey(filters: ResourceFilters) {
  return (Object.keys(emptyResourceFilters) as Array<keyof ResourceFilters>)
    .map((key) => `${key}=${filters[key]}`)
    .join("&");
}
