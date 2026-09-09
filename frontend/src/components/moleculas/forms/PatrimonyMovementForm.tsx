import type { FormEvent } from "react";
import {
  Field,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import { toDateInputValue, toDateInputValueFromIso } from "@/lib/form-dates";
import { patrimonyMovementTypeLabel } from "@/lib/patrimony-movement-labels";
import type { MovimentoPatrimonial } from "@/types/domain";

const editableMovementTypes = ["APORTE", "RETIRADA"] as const;

export function PatrimonyMovementForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const isEditing = Boolean(text(editing, "id"));
  const movementType = text(editing, "tipo", "APORTE") as MovimentoPatrimonial["tipo"];
  const defaultDate =
    toDateInputValueFromIso(text(editing, "data")) || toDateInputValue(new Date());

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Data">
        <StyledInput name="data" defaultValue={defaultDate} required type="date" />
      </Field>
      <Field label="Tipo">
        <StyledSelect
          defaultValue={movementType === "AJUSTE_INICIAL" ? "APORTE" : movementType}
          disabled={movementType === "AJUSTE_INICIAL"}
          name="tipo"
        >
          {editableMovementTypes.map((tipo) => (
            <option key={tipo} value={tipo}>
              {patrimonyMovementTypeLabel(tipo)}
            </option>
          ))}
        </StyledSelect>
      </Field>
      <Field label="Valor">
        <MoneyInput
          min="0.01"
          name="valor"
          placeholder="0,00"
          required
          step="0.01"
          defaultValue={numberText(editing, "valor")}
        />
      </Field>
      <Field label="Descrição">
        <StyledInput
          name="descricao"
          defaultValue={text(editing, "descricao")}
          placeholder="Ex.: Aporte do salário, saldo inicial no CDB..."
          required
        />
      </Field>
      <FormActions editing={isEditing} onCancel={props.onCancel} />
    </Form>
  );
}
