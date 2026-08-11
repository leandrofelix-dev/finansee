import type { ReactNode } from "react";
import { Filter, FilterX, Plus } from "lucide-react";

import { Card } from "@/components/atoms/card";
import { Button } from "@/components/atoms/Button";
import { Field, StyledInput } from "@/components/moleculas/FormControls";
import { TablePagination, type TablePaginationProps } from "@/components/moleculas/TablePagination";
import { cn } from "@/lib/utils";

export type CrudPanelPagination = TablePaginationProps & {
  onPageSizeChange: (pageSize: number) => void;
};

export function CrudPanel({
  children,
  description = "busque, filtre e gerencie os registros",
  extraFilters,
  filtering = false,
  hasActiveFilters,
  onClear,
  onCreate,
  onFilter,
  onQueryChange,
  pagination,
  query,
  recordsToolbar,
  title,
  canCreate = true,
}: {
  children: ReactNode;
  description?: string | null;
  extraFilters?: ReactNode;
  filtering?: boolean;
  hasActiveFilters: boolean;
  onClear: () => void;
  onCreate: () => void;
  onFilter: () => void;
  onQueryChange: (query: string) => void;
  pagination?: CrudPanelPagination;
  query: string;
  recordsToolbar?: ReactNode;
  title: string;
  canCreate?: boolean;
}) {
  return (
    <>
      <Card className="gap-0 overflow-hidden rounded-[8px] border border-border bg-card p-0 ring-0 shadow-none">
        <div className="border-b border-border px-4 py-4 sm:px-5">
          <h2 className="m-0 text-base font-bold text-foreground">{title}</h2>
          {description ? <span className="text-sm text-muted-foreground">{description}</span> : null}
        </div>

        <form
          className="grid min-w-0 gap-3 border-b border-border px-4 py-3 sm:px-5"
          onSubmit={(event) => {
            event.preventDefault();
            onFilter();
          }}
        >
          <div className="flex min-w-0 flex-col gap-2 lg:flex-row lg:items-end">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1.5fr)_repeat(auto-fit,minmax(9rem,1fr))]">
              <Field label="Buscar">
                <StyledInput
                  onChange={(event) => onQueryChange(event.target.value)}
                  placeholder={`Buscar em ${title.toLowerCase()}...`}
                  type="search"
                  value={query}
                />
              </Field>
              {extraFilters}
            </div>
            <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2 lg:pb-0.5">
              <Button loading={filtering} type="submit">
                <Filter size={16} />
                Filtrar
              </Button>
              {hasActiveFilters ? (
                <Button onClick={onClear} type="button" variant="secondary">
                  <FilterX size={16} />
                  Limpar
                </Button>
              ) : null}
            </div>
          </div>
          {recordsToolbar ? <div className="min-w-0">{recordsToolbar}</div> : null}
        </form>

        <div className="grid min-w-0 gap-3 px-4 py-5 sm:px-5">
          <div className="grid min-w-0 gap-3">
            {children}
            {pagination ? (
              <TablePagination
                onPageChange={pagination.onPageChange}
                onPageSizeChange={pagination.onPageSizeChange}
                page={pagination.page}
                pageSize={pagination.pageSize}
                totalItems={pagination.totalItems}
                totalPages={pagination.totalPages}
              />
            ) : null}
          </div>
        </div>
      </Card>

      {canCreate ? (
        <Button
          aria-label="Cadastrar"
          className={cn(
            "fixed z-40 size-14 shadow-lg",
            "right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]",
            "max-md:bottom-[calc(var(--bottom-dock-height)+0.35rem)]",
            "md:right-6 md:bottom-6"
          )}
          onClick={onCreate}
          size="icon"
          type="button"
        >
          <Plus className="size-[1.375rem]" />
        </Button>
      ) : null}
    </>
  );
}
