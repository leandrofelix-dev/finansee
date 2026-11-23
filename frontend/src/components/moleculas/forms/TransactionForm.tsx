import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
} from "@/components/moleculas/FormControls";
import { CardSelect, CategorySelect } from "@/components/moleculas/forms/EntitySelects";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import { formatMonthYearLabel, parseDateInputValue, toDateInputValueFromIso } from "@/lib/form-dates";
import { miscTransactionAllowsCardLink, invoiceMonthYearForChargeDate } from "@finances/shared-types";
import type { Cartao, Categoria } from "@/types/domain";

export function TransactionForm(props: {
  cards?: Cartao[];
  categories: Categoria[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const cards = props.cards ?? [];
  const allowsCard = miscTransactionAllowsCardLink();
  const [data, setData] = useState(() => toDateInputValueFromIso(text(editing, "data")));
  const [cartaoId, setCartaoId] = useState(() => text(editing, "cartaoId"));
  const selectedCard = cards.find((card) => card.id === cartaoId);
  const purchaseDate = parseDateInputValue(data);
  const billing =
    selectedCard && purchaseDate
      ? invoiceMonthYearForChargeDate(purchaseDate, selectedCard.diaFechamento)
      : null;

  function handleDateChange(event: ChangeEvent<HTMLInputElement>) {
    setData(event.target.value);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <input name="tipo" type="hidden" value="SAIDA" />
      <Field label="Descrição">
        <StyledInput name="descricao" defaultValue={text(editing, "descricao")} required />
      </Field>
      <FieldGroup>
        <Field label="Valor">
          <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
        </Field>
        <Field label="Data">
          <StyledInput name="data" onChange={handleDateChange} required type="date" value={data} />
        </Field>
      </FieldGroup>
      <Field label="Categoria">
        <CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} required />
      </Field>
      {allowsCard ? (
        <Field
          hint={
            billing
              ? `Entra na fatura de ${formatMonthYearLabel(billing.year, billing.month)}.`
              : "Opcional. A data da compra define a fatura."
          }
          label="Cartão"
        >
          <input name="cartaoId" type="hidden" value={cartaoId} />
          <CardSelect
            cards={cards}
            emptyLabel="Sem cartão"
            onChange={setCartaoId}
            value={cartaoId}
          />
        </Field>
      ) : null}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
