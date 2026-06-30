import type { FormEvent } from "react";
import {
  Field,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { patrimonyTypeLabels } from "@/lib/patrimony-labels";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import type { PosicaoPatrimonial } from "@/types/domain";

export function PatrimonyForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const defaultTipo = (text(editing, "tipo", "RESERVA_EMERGENCIA") as PosicaoPatrimonial["tipo"]) || "RESERVA_EMERGENCIA";

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição">
        <StyledInput
          name="descricao"
          defaultValue={text(editing, "descricao")}
          placeholder="Ex.: Reserva Nubank, Tesouro Selic..."
          required
        />
      </Field>
      <Field label="Valor atual">
        <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
      </Field>
      <Field label="Tipo">
        <StyledSelect name="tipo" defaultValue={defaultTipo}>
          {Object.entries(patrimonyTypeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(text(editing, "id"))} onCancel={props.onCancel} />
    </Form>
  );
}
