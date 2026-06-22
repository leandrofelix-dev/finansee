import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/select";
import { StyledSelect } from "@/components/moleculas/FormControls";
import type { Cartao, Categoria } from "@/types/domain";

function CardOptionLabel({ color, name }: { color: string; name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span>{name}</span>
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

  return (
    <StyledSelect
      defaultValue={onChange ? undefined : defaultValue ?? ""}
      name={onChange ? undefined : "categoriaId"}
      onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      required={required}
      value={onChange ? value ?? "" : undefined}
    >
      <option value="">{emptyLabel}</option>
      {categories.map((category) => (
        <option key={category.id} value={category.id}>
          {category.nome}
        </option>
      ))}
    </StyledSelect>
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
