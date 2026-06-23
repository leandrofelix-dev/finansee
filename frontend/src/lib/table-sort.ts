import { useCallback, useEffect, useMemo, useState } from "react";

import { usePagination, type UsePaginationOptions } from "@/hooks/usePagination";

export type SortDirection = "asc" | "desc";

export type TableSortState<K extends string> = {
  key: K;
  direction: SortDirection;
} | null;

export type TableSortBinding = {
  getDirection: (key: string) => SortDirection | null;
  toggle: (key: string) => void;
};

export function compareStrings(left: string, right: string) {
  return left.localeCompare(right, "pt-BR", { sensitivity: "base" });
}

export function compareNumbers(left: number, right: number) {
  return left - right;
}

export function compareBooleans(left: boolean, right: boolean) {
  return Number(left) - Number(right);
}

export function useTableSort<T, K extends string>(
  items: T[],
  comparators: Record<K, (left: T, right: T) => number>,
  options?: {
    defaultSort?: { key: K; direction?: SortDirection };
    resetKey?: string;
  }
) {
  const [sort, setSort] = useState<TableSortState<K>>(
    options?.defaultSort
      ? { key: options.defaultSort.key, direction: options.defaultSort.direction ?? "asc" }
      : null
  );

  useEffect(() => {
    setSort(
      options?.defaultSort
        ? { key: options.defaultSort.key, direction: options.defaultSort.direction ?? "asc" }
        : null
    );
  }, [options?.defaultSort, options?.resetKey]);

  const sortedItems = useMemo(() => {
    if (!sort) {
      return items;
    }

    const compare = comparators[sort.key];
    if (!compare) {
      return items;
    }

    const factor = sort.direction === "asc" ? 1 : -1;
    return [...items].sort((left, right) => compare(left, right) * factor);
  }, [comparators, items, sort]);

  const getSortDirection = useCallback(
    (key: K) => (sort?.key === key ? sort.direction : null),
    [sort]
  );

  const toggleSort = useCallback((key: K) => {
    setSort((current) => {
      if (current?.key !== key) {
        return { key, direction: "asc" };
      }

      if (current.direction === "asc") {
        return { key, direction: "desc" };
      }

      return null;
    });
  }, []);

  const sortBinding = useMemo<TableSortBinding>(
    () => ({
      getDirection: (key: string) => getSortDirection(key as K),
      toggle: (key: string) => toggleSort(key as K),
    }),
    [getSortDirection, toggleSort]
  );

  return {
    sortedItems,
    sort,
    sortBinding,
    getSortDirection,
    toggleSort,
  };
}

export function useSortedPagination<T, K extends string>(
  items: T[],
  comparators: Record<K, (left: T, right: T) => number>,
  options?: UsePaginationOptions & {
    defaultSort?: { key: K; direction?: SortDirection };
  }
) {
  const { defaultSort, resetKey, ...paginationOptions } = options ?? {};
  const { sortedItems, sortBinding } = useTableSort(items, comparators, { defaultSort, resetKey });
  const pagination = usePagination(sortedItems, { ...paginationOptions, resetKey });

  return {
    ...pagination,
    sort: sortBinding,
  };
}
