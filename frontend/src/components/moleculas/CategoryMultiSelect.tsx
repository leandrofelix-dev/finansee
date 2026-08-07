import { ChevronDown, Tags, X } from "lucide-react";
import { useMemo, type MouseEvent } from "react";

import { Button } from "@/components/atoms/Button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/atoms/popover";
import { MobileOptionRow, MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { getCategoryIcon } from "@/lib/category-icons";
import { joinCategoryIds, parseCategoryIds } from "@/lib/collection-filters";
import { dropdownMenuItemClassName, dropdownMenuPanelClassName } from "@/lib/dropdown-menu-styles";
import { resolveColorGradient } from "@/lib/color-gradient";
import { fieldControlTriggerClassName } from "@/lib/field-control-styles";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { cn } from "@/lib/utils";

type CategoryOption = {
  id: string;
  nome: string;
  cor: string;
  icone: string;
  usoCount?: number;
};

const MOST_USED_CATEGORIES_LIMIT = 6;

function pickMostUsedCategories(categories: CategoryOption[]) {
  return [...categories]
    .filter((category) => (category.usoCount ?? 0) > 0)
    .sort((left, right) => {
      const byUsage = (right.usoCount ?? 0) - (left.usoCount ?? 0);
      if (byUsage !== 0) return byUsage;
      return left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" });
    })
    .slice(0, MOST_USED_CATEGORIES_LIMIT);
}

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
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile);
  const selectedIds = useMemo(() => parseCategoryIds(value), [value]);
  const selectedCategories = useMemo(
    () => categories.filter((category) => selectedIds.includes(category.id)),
    [categories, selectedIds]
  );
  const availableCategories = useMemo(
    () =>
      categories
        .filter((category) => !selectedIds.includes(category.id))
        .sort((left, right) => left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" })),
    [categories, selectedIds]
  );
  const mostUsedCategories = useMemo(
    () => pickMostUsedCategories(availableCategories),
    [availableCategories]
  );
  const mostUsedIds = useMemo(
    () => new Set(mostUsedCategories.map((category) => category.id)),
    [mostUsedCategories]
  );
  const remainingCategories = useMemo(
    () => availableCategories.filter((category) => !mostUsedIds.has(category.id)),
    [availableCategories, mostUsedIds]
  );

  function addCategory(id: string) {
    onChange(joinCategoryIds([...selectedIds, id]));
  }

  function removeCategory(id: string, event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    onChange(joinCategoryIds(selectedIds.filter((current) => current !== id)));
  }

  function renderCategoryRows(items: CategoryOption[], mobile: boolean) {
    return items.map((category) => {
      const Icon = getCategoryIcon(category.icone);

      if (mobile) {
        return (
          <MobileOptionRow key={category.id} onClick={() => addCategory(category.id)}>
            <span
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundImage: resolveColorGradient(category.cor) }}
            >
              <Icon size={14} />
            </span>
            <span>{category.nome}</span>
          </MobileOptionRow>
        );
      }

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
    });
  }

  function renderCategoryList(mobile: boolean) {
    if (availableCategories.length === 0) {
      return mobile ? (
        <p className="flex items-center gap-2 px-1 py-3 text-sm text-muted-foreground">
          <Tags size={16} />
          Todas as categorias selecionadas
        </p>
      ) : (
        <p className="px-3.5 py-2 text-xs text-muted-foreground">Todas as categorias selecionadas</p>
      );
    }

    if (mostUsedCategories.length === 0) {
      return renderCategoryRows(availableCategories, mobile);
    }

    return (
      <>
        <p
          className={cn(
            "text-xs font-semibold tracking-wide text-muted-foreground uppercase",
            mobile ? "px-1 pt-1" : "px-3.5 pt-1.5"
          )}
        >
          Mais usadas
        </p>
        {renderCategoryRows(mostUsedCategories, mobile)}
        {remainingCategories.length > 0 ? (
          <>
            <p
              className={cn(
                "text-xs font-semibold tracking-wide text-muted-foreground uppercase",
                mobile ? "px-1 pt-2" : "px-3.5 pt-2"
              )}
            >
              Todas
            </p>
            {renderCategoryRows(remainingCategories, mobile)}
          </>
        ) : null}
      </>
    );
  }

  const trigger = (
    <>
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
    </>
  );

  const triggerClassName = cn(
    fieldControlTriggerClassName,
    "cursor-pointer justify-between select-none dark:border-input dark:bg-card",
    selectedCategories.length > 0
      ? "min-h-10 h-auto items-start py-1.5"
      : "items-center text-muted-foreground"
  );

  if (isMobile) {
    return (
      <>
        <Button
          aria-expanded={open}
          aria-haspopup="dialog"
          className={triggerClassName}
          onClick={() => setOpen(true)}
          type="button"
          variant="field"
        >
          {trigger}
        </Button>
        <MobileOptionSheet
          onOpenChange={handleOpenChange}
          open={open}
          sheetDrag={sheetDrag}
          title="Categorias"
        >
          <div className="grid gap-2">{renderCategoryList(true)}</div>
        </MobileOptionSheet>
      </>
    );
  }

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger nativeButton={false} className={triggerClassName}>
        {trigger}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("max-h-80 w-(--anchor-width) min-w-[245px]", dropdownMenuPanelClassName)}
        sideOffset={4}
      >
        {renderCategoryList(false)}
      </PopoverContent>
    </Popover>
  );
}
