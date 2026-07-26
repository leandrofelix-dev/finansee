import { useState, type FormEvent } from "react";
import {
  debtShowPaidStatus,
  debtShowRecurringFields,
} from "@finances/shared-types";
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
import {
  booleanText,
  normalizeDebtFormBeforeSubmit,
  numberText,
  text,
} from "@/components/moleculas/forms/form-utils";
import { toDateInputValueFromIso } from "@/lib/form-dates";
import type { Categoria } from "@/types/domain";

export function DebtForm(props: {
  categories: Categoria[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const [recorrente, setRecorrente] = useState(() => booleanText(editing, "recorrente") === "true");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    normalizeDebtFormBeforeSubmit(event.currentTarget, recorrente);
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <Field label="Descrição">
        <StyledInput name="descricao" defaultValue={text(editing, "descricao")} required />
      </Field>
      <FieldGroup>
        <Field label="Valor">
          <MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required />
        </Field>
        <Field label="Data / início">
          <StyledInput
            name="data"
            type="date"
            defaultValue={toDateInputValueFromIso(text(editing, "data"))}
            required
          />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect
            name="recorrente"
            onChange={(event) => setRecorrente(event.target.value === "true")}
            value={recorrente ? "true" : "false"}
          >
            <option value="false">Isolada</option>
            <option value="true">Recorrente</option>
          </StyledSelect>
        </Field>
        {debtShowRecurringFields(recorrente) ? (
          <Field label="Dia recorrente">
            <StyledInput
              name="diaVencimento"
              type="number"
              min="1"
              max="31"
              defaultValue={numberText(editing, "diaVencimento")}
            />
          </Field>
        ) : null}
      </FieldGroup>
      <FieldGroup>
        <Field label="Categoria">
          <CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} />
        </Field>
        {debtShowRecurringFields(recorrente) ? (
          <Field label="Fim opcional">
            <StyledInput
              defaultToToday={false}
              defaultValue={toDateInputValueFromIso(text(editing, "dataFim"))}
              name="dataFim"
              type="date"
            />
          </Field>
        ) : null}
      </FieldGroup>
      {debtShowPaidStatus(recorrente) ? (
        <Field label="Status">
          <StyledSelect name="pago" defaultValue={booleanText(editing, "pago")}>
            <option value="false">Pendente</option>
            <option value="true">Paga</option>
          </StyledSelect>
        </Field>
      ) : null}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
