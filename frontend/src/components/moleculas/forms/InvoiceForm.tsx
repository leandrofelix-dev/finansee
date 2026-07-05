import type { FormEvent } from "react";
import { invoiceIdentityLocked } from "@finances/shared-types";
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
import {
  booleanText,
  normalizeInvoiceFormBeforeSubmit,
  numberText,
  text,
} from "@/components/moleculas/forms/form-utils";
import { formatCurrency } from "@/lib/format";
import type { Cartao } from "@/types/domain";

export function InvoiceForm(props: {
  cards: Cartao[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const isEditing = Boolean(props.editing);
  const identityLocked = invoiceIdentityLocked(isEditing);
  const valorEsperado = numberText(editing, "valorEsperado");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    normalizeInvoiceFormBeforeSubmit(event.currentTarget);
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <Field label="Cartão">
        {identityLocked ? (
          <>
            <input name="cartaoId" type="hidden" value={text(editing, "cartaoId")} />
            <StyledInput disabled value={props.cards.find((c) => c.id === text(editing, "cartaoId"))?.nome ?? ""} />
          </>
        ) : (
          <CardSelect cards={props.cards} defaultValue={text(editing, "cartaoId")} required />
        )}
      </Field>
      <FieldGroup>
        <Field label="Mês">
          {identityLocked ? (
            <>
              <input name="mes" type="hidden" value={numberText(editing, "mes")} />
              <StyledInput disabled readOnly value={numberText(editing, "mes")} />
            </>
          ) : (
            <StyledInput
              name="mes"
              type="number"
              min="1"
              max="12"
              defaultValue={numberText(editing, "mes")}
              required
            />
          )}
        </Field>
        <Field label="Ano">
          {identityLocked ? (
            <>
              <input name="ano" type="hidden" value={numberText(editing, "ano")} />
              <StyledInput disabled readOnly value={numberText(editing, "ano")} />
            </>
          ) : (
            <StyledInput
              name="ano"
              type="number"
              min="2000"
              defaultValue={numberText(editing, "ano", String(new Date().getFullYear()))}
              required
            />
          )}
        </Field>
      </FieldGroup>
      <FieldGroup>
        {isEditing && valorEsperado ? (
          <Field hint="Calculado automaticamente pelas parcelas do cartão." label="Valor esperado">
            <p className="text-sm font-medium tabular-nums">{formatCurrency(Number(valorEsperado))}</p>
          </Field>
        ) : null}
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
      <FormActions editing={isEditing} onCancel={props.onCancel} />
    </Form>
  );
}
