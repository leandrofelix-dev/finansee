import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { getCategoryIcon } from "@/lib/category-icons";
import { colorGradientStyle, resolveColorGradient } from "@/lib/color-gradient";
import type { Cartao, Categoria } from "@/types/domain";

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
  const emptyLabel = onChange ? "Todas" : required ? "Selecione" : "Sem categoria";
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? "");
  const selectedValue = value === undefined ? internalValue : (value ?? "");
  const selectedCategory = categories.find((category) => category.id === selectedValue);

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.(nextValue);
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
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              <CategoryOptionLabel category={category} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

export function CardSelect({
  cards,
  defaultValue,
  onChange,
  required,
  value,
}: {
  cards: Cartao[];
  defaultValue?: string;
  onChange?: (cardId: string) => void;
  required?: boolean;
  value?: string;
}) {
  const emptyLabel = onChange ? "Todos" : required ? "Selecione" : "Sem cartão";
  const [internalValue, setInternalValue] = useState(() => defaultValue ?? "");
  const selectedValue = value === undefined ? internalValue : (value ?? "");
  const selectedCard = cards.find((card) => card.id === selectedValue);

  function updateValue(nextValue: string | null) {
    if (nextValue === null) {
      return;
    }

    if (value === undefined) {
      setInternalValue(nextValue);
    }

    onChange?.(nextValue);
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
              emptyLabel
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{emptyLabel}</SelectItem>
          {cards.map((card) => (
            <SelectItem key={card.id} value={card.id}>
              <CardOptionLabel color={card.cor} name={card.nome} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
