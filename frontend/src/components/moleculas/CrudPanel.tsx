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
      <Card className="gap-0 overflow-hidden rounded-[8px] border border-border bg-card p-0 ring-0 shadow-none">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="m-0 text-base font-bold text-foreground">{title}</h2>
            <span className="text-sm text-muted-foreground">busque, filtre e gerencie os registros</span>
          </div>
          {canCreate ? (
            <Button className="hidden shrink-0 md:inline-flex" onClick={onCreate} type="button">
              <Plus size={16} />
              Cadastrar
            </Button>
          ) : null}
        </div>

        <form
          className="grid gap-3 px-5 pt-4 pb-4"
          onSubmit={(event) => {
            event.preventDefault();
            onFilter();
          }}
        >
          <div className="grid items-start gap-2 md:grid-cols-2 xl:grid-cols-4">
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
          {recordsToolbar ? <div className="justify-self-start">{recordsToolbar}</div> : null}
          <div className="flex flex-col items-start justify-start gap-3 justify-self-start">
            <div className="flex flex-nowrap items-center justify-start gap-2">
              <Button loading={filtering} type="submit">
                <Filter size={16} />
                Filtrar
              </Button>
              {hasActiveFilters ? (
                <Button onClick={onClear} type="button" variant="secondary">
                  <FilterX size={16} />
                  Limpar filtros
                </Button>
              ) : null}
            </div>
          </div>
        </form>

        <div className="grid gap-3 px-5 pb-4 pt-4">
          <div className="grid gap-3">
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
