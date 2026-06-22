import type { FormEvent } from "react";
import { ColorPicker } from "@/components/moleculas/ColorPicker";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
} from "@/components/moleculas/FormControls";
import { categoryColorOptions } from "@/components/moleculas/forms/category-colors";
import { numberText, text } from "@/components/moleculas/forms/form-utils";

export function CardForm({
  editing,
  onSubmit,
  onCancel,
}: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  return (
    <Form key={text(editing ?? {}, "id", "new")} onSubmit={onSubmit}>
      <Field label="Nome">
        <StyledInput name="nome" defaultValue={text(editing ?? {}, "nome")} required />
      </Field>
      <FieldGroup>
        <Field label="Limite">
          <MoneyInput name="limite" step="0.01" defaultValue={numberText(editing ?? {}, "limite")} required />
        </Field>
        <ColorPicker
          defaultValue={text(editing ?? {}, "cor", "#111827")}
          label="Cor"
          name="cor"
          options={categoryColorOptions}
        />
      </FieldGroup>
      <FieldGroup>
        <Field label="Fecha dia">
          <StyledInput
            name="diaFechamento"
            type="number"
            min="1"
            max="31"
            defaultValue={numberText(editing ?? {}, "diaFechamento")}
            required
          />
        </Field>
        <Field label="Vence dia">
          <StyledInput
            name="diaVencimento"
            type="number"
            min="1"
            max="31"
            defaultValue={numberText(editing ?? {}, "diaVencimento")}
            required
          />
        </Field>
      </FieldGroup>
      <FormActions editing={Boolean(editing)} onCancel={onCancel} />
    </Form>
  );
}
