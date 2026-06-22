import type { FormEvent } from "react";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { CategorySelect } from "@/components/moleculas/forms/EntitySelects";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import { toDateInputValueFromIso } from "@/lib/form-dates";
import type { Categoria } from "@/types/domain";

export function TransactionForm(props: {
  categories: Categoria[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição">
        <StyledInput name="descricao" defaultValue={text(editing, "descricao")} required />
      </Field>
      <FieldGroup>
        <Field label="Valor">
          <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
        </Field>
        <Field label="Data">
          <StyledInput
            name="data"
            type="date"
            defaultValue={toDateInputValueFromIso(text(editing, "data"))}
            required
          />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Tipo">
          <StyledSelect name="tipo" defaultValue={text(editing, "tipo", "SAIDA")} required>
            <option value="SAIDA">Saída</option>
            <option value="ENTRADA">Entrada</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria">
          <CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} required />
        </Field>
      </FieldGroup>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
