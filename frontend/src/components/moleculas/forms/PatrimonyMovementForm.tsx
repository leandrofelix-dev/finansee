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
import type { MovimentoPatrimonial } from "@/types/domain";

const movementTypeLabels: Record<MovimentoPatrimonial["tipo"], string> = {
  APORTE: "Aporte",
  RETIRADA: "Retirada",
  AJUSTE_INICIAL: "Saldo inicial",
};

export function PatrimonyMovementForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const isEditing = Boolean(text(editing, "id"));
  const movementType = text(editing, "tipo", "APORTE") as MovimentoPatrimonial["tipo"];
  const defaultDate = text(editing, "data").slice(0, 10) || new Date().toISOString().slice(0, 10);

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
          {(["APORTE", "RETIRADA"] as const).map((tipo) => (
            <option key={tipo} value={tipo}>
              {movementTypeLabels[tipo]}
            </option>
          ))}
        </StyledSelect>
      </Field>
      <Field label="Valor">
        <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
      </Field>
      <Field label="Descrição">
        <StyledInput
          name="descricao"
          defaultValue={text(editing, "descricao")}
          placeholder="Ex.: Aporte do salário, retirada para emergência..."
          required
        />
      </Field>
      <FormActions editing={isEditing} onCancel={props.onCancel} />
    </Form>
  );
}
