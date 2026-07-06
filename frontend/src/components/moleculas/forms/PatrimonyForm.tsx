import type { FormEvent } from "react";
import {
  Field,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
} from "@/components/moleculas/FormControls";
import { numberText, text } from "@/components/moleculas/forms/form-utils";

export function PatrimonyForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <input name="tipo" type="hidden" value="OUTRO_INVESTIMENTO" />
      <Field label="Descrição">
        <StyledInput
          name="descricao"
          defaultValue={text(editing, "descricao")}
          placeholder="Ex.: Tesouro Selic, ações, previdência..."
          required
        />
      </Field>
      <Field label="Valor atual">
        <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
      </Field>
      <FormActions editing={Boolean(text(editing, "id"))} onCancel={props.onCancel} />
    </Form>
  );
}
