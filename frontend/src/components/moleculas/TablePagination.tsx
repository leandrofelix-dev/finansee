import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { StyledSelect } from "@/components/moleculas/FormControls";
import { PAGE_SIZE_OPTIONS, paginationRange } from "@/lib/pagination";

export type TablePaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
};

export function TablePagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: TablePaginationProps) {
  if (totalItems === 0 && !onPageSizeChange) {
    return null;
  }

  const { from, to } = paginationRange(page, pageSize, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange ? (
          <StyledSelect
            aria-label="Registros por página"
            className="w-auto min-w-16"
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            size="sm"
            value={String(pageSize)}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </StyledSelect>
        ) : null}

        {totalItems > 0 ? (
          <p className="m-0 text-sm text-muted-foreground">
            Mostrando {from}–{to} de {totalItems}
          </p>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">Nenhum registro encontrado</p>
        )}
      </div>

      {totalItems > 0 ? (
        <div className="flex items-center gap-2">
          <Button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            size="sm"
            type="button"
            variant="secondary"
          >
            <ChevronLeft size={16} />
            Anterior
          </Button>
          <span className="min-w-16 text-center text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <Button
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            size="sm"
            type="button"
            variant="secondary"
          >
            Próxima
            <ChevronRight size={16} />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
