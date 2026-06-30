export const DEFAULT_PAGE_SIZE = 10;

export const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100] as const;

export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

const PAGE_SIZE_STORAGE_KEY = "financee-page-size";
const LEGACY_PAGE_SIZE_KEY = "fynix-page-size";

function isValidPageSize(value: unknown): value is PageSizeOption {
  return typeof value === "number" && PAGE_SIZE_OPTIONS.includes(value as PageSizeOption);
}

export function readStoredPageSize(screenKey: string, fallback: number = DEFAULT_PAGE_SIZE) {
  if (typeof window === "undefined") {
    return fallback;
  }

  try {
    let raw = window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY);
    if (!raw) {
      raw = window.localStorage.getItem(LEGACY_PAGE_SIZE_KEY);
    }
    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const value = parsed[screenKey];
    return isValidPageSize(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredPageSize(screenKey: string, pageSize: number) {
  if (typeof window === "undefined" || !isValidPageSize(pageSize)) {
    return;
  }

  try {
    const raw = window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    parsed[screenKey] = pageSize;
    window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore quota or parse errors.
  }
}

export function getTotalPages(totalItems: number, pageSize: number) {
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

export function paginateSlice<T>(items: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function paginationRange(page: number, pageSize: number, totalItems: number) {
  if (totalItems === 0) {
    return { from: 0, to: 0 };
  }

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);
  return { from, to };
}

export function filterResetKey(filter: Record<string, string>) {
  return Object.entries(filter)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
}
