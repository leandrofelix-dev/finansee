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
import { CardSelect } from "@/components/moleculas/forms/EntitySelects";
import { booleanText, numberText, text } from "@/components/moleculas/forms/form-utils";
import type { Cartao } from "@/types/domain";

export function InvoiceForm(props: {
  cards: Cartao[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Cartão">
        <CardSelect cards={props.cards} defaultValue={text(editing, "cartaoId")} required />
      </Field>
      <FieldGroup>
        <Field label="Mês">
          <StyledInput name="mes" type="number" min="1" max="12" defaultValue={numberText(editing, "mes")} required />
        </Field>
        <Field label="Ano">
          <StyledInput
            name="ano"
            type="number"
            min="2000"
            defaultValue={numberText(editing, "ano", String(new Date().getFullYear()))}
            required
          />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Valor esperado">
          <MoneyInput name="valorEsperado" step="0.01" defaultValue={numberText(editing, "valorEsperado")} />
        </Field>
        <Field label="Valor real">
          <MoneyInput name="valorReal" step="0.01" defaultValue={numberText(editing, "valorReal")} required />
        </Field>
      </FieldGroup>
      <Field label="Valor real confirmado pelo usuário">
        <StyledSelect name="valorRealManual" defaultValue={booleanText(editing, "valorRealManual", "true")}>
          <option value="true">Sim — prevalece na projeção</option>
          <option value="false">Não — usar esperado quando disponível</option>
        </StyledSelect>
      </Field>
      <Field label="Status">
        <StyledSelect name="status" defaultValue={text(editing, "status", "ABERTA")}>
          <option value="ABERTA">Aberta</option>
          <option value="FECHADA">Fechada</option>
          <option value="PAGA">Paga</option>
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
