import { type ReactNode } from "react";
import { createPortal } from "react-dom";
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
  const createFab =
    canCreate && typeof document !== "undefined"
      ? createPortal(
          <Button
            aria-label="Cadastrar"
            className={cn(
              // Portal to body: fixed FABs inside .app-content are clipped by overflow
              // and sit under the bottom dock on mobile.
              "fixed z-[60] size-14 shadow-lg md:hidden",
              "right-4 bottom-[calc(var(--bottom-dock-height)+0.35rem)]"
            )}
            onClick={onCreate}
            size="icon"
            type="button"
          >
            <Plus className="size-[1.375rem]" />
          </Button>,
          document.body
        )
      : null;

  return (
    <>
      <Card className="gap-0 overflow-hidden border border-border bg-card p-0 ring-0 shadow-none">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="m-0 text-[length:var(--finansee-text-title)] font-semibold text-foreground">{title}</h2>
            {description ? (
              <span className="hidden text-[length:var(--finansee-text-meta)] text-muted-foreground sm:inline">
                {description}
              </span>
            ) : null}
          </div>
          {canCreate ? (
            <Button className="hidden shrink-0 md:inline-flex" onClick={onCreate} type="button">
              <Plus size={16} />
              Cadastrar
            </Button>
          ) : null}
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

      {createFab}
    </>
  );
}
