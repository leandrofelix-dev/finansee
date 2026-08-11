import { useState, type ChangeEvent, type FormEvent } from "react";
import { RotateCcw } from "lucide-react";
import { invoiceIdentityLocked } from "@finances/shared-types";
import { Button } from "@/components/atoms/Button";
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

function isManualOverride(editing: Record<string, unknown> | null, isEditing: boolean) {
  if (!isEditing) {
    return true;
  }

  return booleanText(editing ?? {}, "valorRealManual", "false") === "true";
}

function initialInvoiceAmount(editing: Record<string, unknown> | null, isManual: boolean) {
  if (!editing) {
    return "";
  }

  const expected = numberText(editing, "valorEsperado");
  const real = numberText(editing, "valorReal");

  if (!isManual && expected) {
    return expected;
  }

  return real;
}

export function InvoiceForm(props: {
  cards: Cartao[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const isEditing = Boolean(props.editing);
  const identityLocked = invoiceIdentityLocked(isEditing);
  const valorEsperadoText = numberText(editing, "valorEsperado");
  const valorEsperado = valorEsperadoText ? Number(valorEsperadoText) : null;
  const hasProjectedAmount = valorEsperado != null && Number.isFinite(valorEsperado);

  const [valorRealManual, setValorRealManual] = useState(() => isManualOverride(props.editing, isEditing));
  const [valorReal, setValorReal] = useState(() =>
    initialInvoiceAmount(props.editing, isManualOverride(props.editing, isEditing))
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    normalizeInvoiceFormBeforeSubmit(event.currentTarget);
    props.onSubmit(event);
  }

  function handleAmountChange(event: ChangeEvent<HTMLInputElement>) {
    setValorReal(event.target.value);
    setValorRealManual(true);
  }

  function handleRevertToProjected() {
    if (!hasProjectedAmount) {
      return;
    }

    setValorReal(String(valorEsperado));
    setValorRealManual(false);
  }

  const canRevert = isEditing && hasProjectedAmount && valorRealManual;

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
      {isEditing && hasProjectedAmount ? (
        <Field hint="Soma automática das parcelas do cartão neste ciclo." label="Gastos previstos">
          <p className="text-sm font-medium tabular-nums">{formatCurrency(valorEsperado)}</p>
        </Field>
      ) : null}
      <Field
        hint={
          valorRealManual
            ? "Valor editado manualmente — prevalece na projeção."
            : hasProjectedAmount
              ? "Usando os gastos previstos na projeção. Edite para sobrescrever."
              : undefined
        }
        label="Valor da fatura"
      >
        <MoneyInput name="valorReal" onChange={handleAmountChange} required value={valorReal} />
      </Field>
      <input name="valorRealManual" type="hidden" value={valorRealManual ? "true" : "false"} />
      {canRevert ? (
        <Button className="justify-self-start" onClick={handleRevertToProjected} type="button" variant="secondary">
          <RotateCcw size={16} />
          Reverter para gastos previstos
        </Button>
      ) : null}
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
