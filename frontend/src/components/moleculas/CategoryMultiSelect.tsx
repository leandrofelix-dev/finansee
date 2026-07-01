import { ChevronDown, X } from "lucide-react";
import { useMemo, type MouseEvent } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/atoms/popover";
import { getCategoryIcon } from "@/lib/category-icons";
import { joinCategoryIds, parseCategoryIds } from "@/lib/collection-filters";
import { dropdownMenuItemClassName, dropdownMenuPanelClassName } from "@/lib/dropdown-menu-styles";
import { resolveColorGradient } from "@/lib/color-gradient";
import { cn } from "@/lib/utils";

type CategoryOption = {
  id: string;
  nome: string;
  cor: string;
  icone: string;
};

export function CategoryMultiSelect({
  categories,
  onChange,
  placeholder = "Todas",
  value = "",
}: {
  categories: CategoryOption[];
  onChange: (categoryIds: string) => void;
  placeholder?: string;
  value?: string;
}) {
  const selectedIds = useMemo(() => parseCategoryIds(value), [value]);
  const selectedCategories = useMemo(
    () => categories.filter((category) => selectedIds.includes(category.id)),
    [categories, selectedIds]
  );
  const availableCategories = useMemo(
    () => categories.filter((category) => !selectedIds.includes(category.id)),
    [categories, selectedIds]
  );

  function addCategory(id: string) {
    onChange(joinCategoryIds([...selectedIds, id]));
  }

  function removeCategory(id: string, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    onChange(joinCategoryIds(selectedIds.filter((current) => current !== id)));
  }

  return (
    <Popover>
      <PopoverTrigger
        nativeButton={false}
        className={cn(
          "flex w-full cursor-pointer justify-between gap-2 rounded-[8px] border border-border bg-card px-3 text-sm font-normal transition-[border-color,box-shadow] outline-none select-none hover:bg-card focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-expanded:border-primary aria-expanded:ring-2 aria-expanded:ring-primary/20 dark:border-input dark:bg-card",
          selectedCategories.length > 0
            ? "min-h-10 items-start py-1.5"
            : "min-h-10 items-center py-2 text-muted-foreground"
        )}
      >
        {selectedCategories.length > 0 ? (
          <span className="flex min-w-0 flex-1 flex-wrap content-start items-start gap-1.5 text-left text-foreground">
            {selectedCategories.map((category) => {
              const Icon = getCategoryIcon(category.icone);

              return (
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full py-0.5 pr-1 pl-2 text-xs font-semibold text-white"
                  key={category.id}
                  style={{ backgroundImage: resolveColorGradient(category.cor) }}
                >
                  <Icon className="shrink-0" size={12} />
                  <span>{category.nome}</span>
                  <button
                    aria-label={`Remover ${category.nome}`}
                    className="rounded-full p-0.5 text-white/90 hover:bg-black/15 hover:text-white"
                    onClick={(event) => removeCategory(category.id, event)}
                    type="button"
                  >
                    <X size={10} />
                  </button>
                </span>
              );
            })}
          </span>
        ) : (
          <span className="min-w-0 flex-1 text-left">{placeholder}</span>
        )}
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground",
            selectedCategories.length > 0 ? "mt-2" : undefined
          )}
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("max-h-80 w-(--anchor-width) min-w-[245px]", dropdownMenuPanelClassName)}
        sideOffset={4}
      >
        {availableCategories.length > 0 ? (
          availableCategories.map((category) => {
            const Icon = getCategoryIcon(category.icone);

            return (
              <button
                className={dropdownMenuItemClassName}
                key={category.id}
                onClick={() => addCategory(category.id)}
                type="button"
              >
                <Icon
                  className="shrink-0"
                  size={14}
                  style={{ color: category.cor ?? "var(--finansee-gradient-start)" }}
                />
                <span>{category.nome}</span>
              </button>
            );
          })
        ) : (
          <p className="px-3.5 py-2 text-xs text-muted-foreground">Todas as categorias selecionadas</p>
        )}
      </PopoverContent>
    </Popover>
  );
}
