import { useMemo, useState } from "react";
import { CreditCard, Search, Tags } from "lucide-react";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { MobileOptionRow, MobileOptionSheet } from "@/components/moleculas/MobileOptionSheet";
import { fieldControlTriggerClassName } from "@/lib/field-control-styles";
import { getCategoryIcon } from "@/lib/category-icons";
import { colorGradientStyle, resolveColorGradient } from "@/lib/color-gradient";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useMobileOptionSheet } from "@/hooks/useMobileOptionSheet";
import { cn } from "@/lib/utils";
import type { Cartao, Categoria } from "@/types/domain";

const MOST_USED_CATEGORIES_LIMIT = 6;

function CardOptionLabel({ color, name }: { color: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full" style={colorGradientStyle(color)} />
      <span>{name}</span>
    </span>
  );
}

function CategoryOptionLabel({ category }: { category: Categoria }) {
  const Icon = getCategoryIcon(category.icone);

  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-white"
        style={{ backgroundImage: resolveColorGradient(category.cor) }}
      >
        <Icon size={12} />
      </span>
      <span>{category.nome}</span>
    </span>
  );
}

function CategoryGridTile({
  category,
  selected,
  onSelect,
}: {
  category: Categoria;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = getCategoryIcon(category.icone);

  return (
    <button
      aria-pressed={selected}
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-colors",
        selected
          ? "border-primary bg-primary/10 text-foreground"
          : "border-border bg-card text-foreground hover:bg-muted/60"
      )}
      onClick={onSelect}
      type="button"
    >
      <span
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white shadow-sm"
        style={{ backgroundImage: resolveColorGradient(category.cor) }}
      >
        <Icon size={20} />
      </span>
      <span className="line-clamp-2 w-full text-xs font-medium leading-snug">{category.nome}</span>
    </button>
  );
}

function categoryLetter(name: string) {
  const normalized = name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const letter = normalized.charAt(0).toLocaleUpperCase("pt-BR");
  return /[A-Z]/i.test(letter) ? letter : "#";
}

function sortCategories(categories: Categoria[]) {
  return [...categories].sort((left, right) =>
    left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" })
  );
}

function categoryUsageCount(category: Categoria) {
  return Math.max(0, category.usoCount ?? 0);
}

function pickMostUsedCategories(categories: Categoria[], limit = MOST_USED_CATEGORIES_LIMIT) {
  return [...categories]
    .filter((category) => categoryUsageCount(category) > 0)
    .sort((left, right) => {
      const byUsage = categoryUsageCount(right) - categoryUsageCount(left);
      if (byUsage !== 0) return byUsage;
      return left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" });
    })
    .slice(0, limit);
}

function groupCategoriesByLetter(categories: Categoria[]) {
  const groups = new Map<string, Categoria[]>();
  for (const category of categories) {
    const letter = categoryLetter(category.nome);
    const bucket = groups.get(letter) ?? [];
    bucket.push(category);
    groups.set(letter, bucket);
  }
  return [...groups.entries()].sort(([left], [right]) => {
    if (left === "#") return 1;
    if (right === "#") return -1;
    return left.localeCompare(right, "pt-BR");
  });
}

export function CategorySelect({
  categories,
  defaultValue,
  onChange,
  required,
  value,
}: {
  categories: Categoria[];
  defaultValue?: string;
  onChange?: (categoryId: string) => void;
  required?: boolean;
  value?: string;
}) {
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile);
  const emptyLabel = onChange ? "Todas" : required ? "Selecione" : "Sem categoria";
  const allowEmpty = Boolean(onChange) || !required;
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? "");
  const [query, setQuery] = useState("");
  const selectedValue = value === undefined ? internalValue : (value ?? "");
  const selectedCategory = categories.find((category) => category.id === selectedValue);

  const sortedCategories = useMemo(() => sortCategories(categories), [categories]);

  const filteredCategories = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pt-BR");
    if (!normalized) {
      return sortedCategories;
    }
    return sortedCategories.filter((category) =>
      category.nome.toLocaleLowerCase("pt-BR").includes(normalized)
    );
  }, [query, sortedCategories]);

  const mostUsedCategories = useMemo(
    () => pickMostUsedCategories(filteredCategories),
    [filteredCategories]
  );

  const mostUsedIds = useMemo(
    () => new Set(mostUsedCategories.map((category) => category.id)),
    [mostUsedCategories]
  );

  const remainingSortedCategories = useMemo(
    () => sortedCategories.filter((category) => !mostUsedIds.has(category.id)),
    [mostUsedIds, sortedCategories]
  );

  const groupedCategories = useMemo(
    () => groupCategoriesByLetter(filteredCategories),
    [filteredCategories]
  );

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.(nextValue);
  }

  function selectCategory(nextValue: string) {
    updateValue(nextValue);
    setOpen(false);
    setQuery("");
  }

  function handleSheetOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
    }
    handleOpenChange(nextOpen);
  }

  if (isMobile) {
    return (
      <>
        {!onChange ? (
          <input name="categoriaId" required={required} type="hidden" value={selectedValue} />
        ) : null}
        <Button
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-required={required}
          className={cn(
            fieldControlTriggerClassName,
            !selectedCategory && "text-muted-foreground"
          )}
          onClick={() => setOpen(true)}
          type="button"
          variant="field"
        >
          {selectedCategory ? (
            <CategoryOptionLabel category={selectedCategory} />
          ) : (
            <>
              <Tags size={16} />
              {emptyLabel}
            </>
          )}
        </Button>
        <MobileOptionSheet
          onOpenChange={handleSheetOpenChange}
          open={open}
          sheetDrag={sheetDrag}
          title="Selecionar categoria"
        >
          <div className="sticky top-0 z-10 -mx-4 mb-3 border-b border-border bg-background px-4 pb-3">
            <label className="relative block">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                aria-label="Buscar categoria"
                className="pl-9"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar categoria..."
                type="search"
                value={query}
              />
            </label>
          </div>

          {allowEmpty && !query.trim() ? (
            <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              <button
                aria-pressed={!selectedValue}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 text-center transition-colors",
                  !selectedValue
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/60"
                )}
                onClick={() => selectCategory("")}
                type="button"
              >
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Tags size={20} />
                </span>
                <span className="line-clamp-2 w-full text-xs font-medium leading-snug">{emptyLabel}</span>
              </button>
            </div>
          ) : null}

          {groupedCategories.length === 0 ? (
            <p className="px-1 py-6 text-center text-sm text-muted-foreground">
              Nenhuma categoria encontrada
            </p>
          ) : (
            <div className="grid gap-4">
              {mostUsedCategories.length > 0 ? (
                <section className="grid gap-2">
                  <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Mais usadas
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {mostUsedCategories.map((category) => (
                      <CategoryGridTile
                        category={category}
                        key={`most-used-${category.id}`}
                        onSelect={() => selectCategory(category.id)}
                        selected={selectedValue === category.id}
                      />
                    ))}
                  </div>
                </section>
              ) : null}

              {groupedCategories.map(([letter, items]) => (
                <section key={letter} className="grid gap-2">
                  <h3 className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {letter}
                  </h3>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {items.map((category) => (
                      <CategoryGridTile
                        category={category}
                        key={category.id}
                        onSelect={() => selectCategory(category.id)}
                        selected={selectedValue === category.id}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </MobileOptionSheet>
      </>
    );
  }

  return (
    <>
      {!onChange ? <input name="categoriaId" type="hidden" value={selectedValue} required={required} /> : null}
      <Select onValueChange={updateValue} value={selectedValue}>
        <SelectTrigger>
          <SelectValue>
            {selectedCategory ? (
              <CategoryOptionLabel category={selectedCategory} />
            ) : (
              emptyLabel
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{emptyLabel}</SelectItem>
          {mostUsedCategories.length > 0 ? (
            <>
              <SelectGroup>
                <SelectLabel>Mais usadas</SelectLabel>
                {mostUsedCategories.map((category) => (
                  <SelectItem key={`most-used-${category.id}`} value={category.id}>
                    <CategoryOptionLabel category={category} />
                  </SelectItem>
                ))}
              </SelectGroup>
              {remainingSortedCategories.length > 0 ? (
                <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>Todas</SelectLabel>
                    {remainingSortedCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <CategoryOptionLabel category={category} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </>
              ) : null}
            </>
          ) : (
            sortedCategories.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                <CategoryOptionLabel category={category} />
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
    </>
  );
}

export function CardSelect({
  cards,
  defaultValue,
  emptyLabel,
  onChange,
  required,
  value,
}: {
  cards: Cartao[];
  defaultValue?: string;
  emptyLabel?: string;
  onChange?: (cardId: string) => void;
  required?: boolean;
  value?: string;
}) {
  const isMobile = useIsMobile();
  const { open, setOpen, sheetDrag, handleOpenChange } = useMobileOptionSheet(isMobile);
  const resolvedEmptyLabel = emptyLabel ?? (onChange ? "Todos" : required ? "Selecione" : "Sem cartão");
  const allowEmpty = Boolean(onChange) || !required;
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? "");
  const selectedValue = value === undefined ? internalValue : (value ?? "");
  const selectedCard = cards.find((card) => card.id === selectedValue);
  const sortedCards = useMemo(
    () =>
      [...cards].sort((left, right) =>
        left.nome.localeCompare(right.nome, "pt-BR", { sensitivity: "base" })
      ),
    [cards]
  );

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.(nextValue);
  }

  function selectCard(nextValue: string) {
    updateValue(nextValue);
    setOpen(false);
  }

  if (isMobile) {
    return (
      <>
        {!onChange ? (
          <input name="cartaoId" required={required} type="hidden" value={selectedValue} />
        ) : null}
        <Button
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-required={required}
          className={cn(
            fieldControlTriggerClassName,
            !selectedCard && "text-muted-foreground"
          )}
          onClick={() => setOpen(true)}
          type="button"
          variant="field"
        >
          {selectedCard ? (
            <CardOptionLabel color={selectedCard.cor} name={selectedCard.nome} />
          ) : (
            <>
              <CreditCard size={16} />
              {resolvedEmptyLabel}
            </>
          )}
        </Button>
        <MobileOptionSheet
          onOpenChange={handleOpenChange}
          open={open}
          sheetDrag={sheetDrag}
          title="Selecionar cartão"
        >
          <div className="grid gap-2">
            {allowEmpty ? (
              <MobileOptionRow onClick={() => selectCard("")} selected={!selectedValue}>
                <CreditCard className="shrink-0 text-muted-foreground" size={18} />
                <span>{resolvedEmptyLabel}</span>
              </MobileOptionRow>
            ) : null}
            {sortedCards.map((card) => (
              <MobileOptionRow
                key={card.id}
                onClick={() => selectCard(card.id)}
                selected={selectedValue === card.id}
              >
                <CardOptionLabel color={card.cor} name={card.nome} />
              </MobileOptionRow>
            ))}
          </div>
        </MobileOptionSheet>
      </>
    );
  }

  return (
    <>
      {!onChange ? <input name="cartaoId" type="hidden" value={selectedValue} required={required} /> : null}
      <Select onValueChange={updateValue} value={selectedValue}>
        <SelectTrigger>
          <SelectValue>
            {selectedCard ? (
              <CardOptionLabel color={selectedCard.cor} name={selectedCard.nome} />
            ) : (
              resolvedEmptyLabel
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{resolvedEmptyLabel}</SelectItem>
          {sortedCards.map((card) => (
            <SelectItem key={card.id} value={card.id}>
              <CardOptionLabel color={card.cor} name={card.nome} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
