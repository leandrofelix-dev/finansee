export const GLOBAL_SEARCH_QUERY_KEY = "gsq";
export const GLOBAL_SEARCH_ID_KEY = "gsid";

export function readGlobalSearchParams(searchParams: URLSearchParams) {
  return {
    query: searchParams.get(GLOBAL_SEARCH_QUERY_KEY) ?? "",
    recordId: searchParams.get(GLOBAL_SEARCH_ID_KEY),
  };
}

export function buildGlobalSearchUrl(href: string, label: string, recordId: string) {
  const [pathname, existingSearch = ""] = href.split("?");
  const params = new URLSearchParams(existingSearch);
  params.set(GLOBAL_SEARCH_QUERY_KEY, label);
  params.set(GLOBAL_SEARCH_ID_KEY, recordId);
  return `${pathname}?${params.toString()}`;
}

export function clearGlobalSearchParams(searchParams: URLSearchParams) {
  const next = new URLSearchParams(searchParams);
  next.delete(GLOBAL_SEARCH_QUERY_KEY);
  next.delete(GLOBAL_SEARCH_ID_KEY);
  return next;
}

export function applyGlobalSearchQuery(searchParams: URLSearchParams, query: string) {
  const next = new URLSearchParams(searchParams);
  const normalized = query.trim();

  if (normalized) {
    next.set(GLOBAL_SEARCH_QUERY_KEY, normalized);
  } else {
    next.delete(GLOBAL_SEARCH_QUERY_KEY);
  }

  next.delete(GLOBAL_SEARCH_ID_KEY);
  return next;
}

export function filterItemsByRecordId<T extends { id: string }>(
  items: T[],
  recordId: string | null | undefined,
  enabled: boolean
) {
  if (!enabled || !recordId) {
    return items;
  }

  return items.filter((item) => item.id === recordId);
}
