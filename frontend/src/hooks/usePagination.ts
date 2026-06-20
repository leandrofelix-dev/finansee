import { useEffect, useMemo, useState } from "react";

import { DEFAULT_PAGE_SIZE, getTotalPages, paginateSlice } from "@/lib/pagination";

type UsePaginationOptions = {
  pageSize?: number;
  resetKey?: string;
};

export function usePagination<T>(items: T[], options?: UsePaginationOptions) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(options?.pageSize ?? DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [options?.resetKey]);

  useEffect(() => {
    setPage(1);
  }, [pageSize]);

  const totalItems = items.length;
  const totalPages = getTotalPages(totalItems, pageSize);
  const safePage = Math.min(Math.max(page, 1), totalPages);

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  const pageItems = useMemo(() => paginateSlice(items, safePage, pageSize), [items, safePage, pageSize]);

  return {
    page: safePage,
    pageItems,
    pageSize,
    setPage,
    setPageSize,
    totalItems,
    totalPages,
  };
}
