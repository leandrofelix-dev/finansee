import { useState, type FormEvent } from "react";
import { Textarea } from "@/components/atoms/textarea";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { booleanText, normalizeIncomeFormBeforeSubmit, numberText, text } from "@/components/moleculas/forms/form-utils";
import { toDateInputValueFromIso, toMonthInputValueFromIso } from "@/lib/form-dates";

export function IncomeForm(props: {
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialType =
    text(editing, "tipoRecorrencia", booleanText(editing, "recorrente") === "true" ? "MENSAL" : "NENHUMA") || "NENHUMA";
  const initialDurationType = numberText(editing, "quantidadeRecorrencias") ? "COUNT" : "PERMANENT";
  const [tipoRecorrencia, setTipoRecorrencia] = useState(initialType);
  const [durationType, setDurationType] = useState(initialDurationType);
  const fallbackDate = text(editing, "data");
  const fallbackDay = fallbackDate ? new Date(fallbackDate).getDate() : new Date().getDate();
  const fallbackWeekday = fallbackDate ? new Date(fallbackDate).getDay() : new Date().getDay();
  const fallbackMonth = fallbackDate ? new Date(fallbackDate).getMonth() + 1 : new Date().getMonth() + 1;
  const showMonthlyStart = tipoRecorrencia === "MENSAL" && durationType !== "PERMANENT";
  const showGenericStart =
    tipoRecorrencia !== "NENHUMA" &&
    tipoRecorrencia !== "MENSAL" &&
    !(tipoRecorrencia === "SEMANAL" && durationType === "PERMANENT");
  const weeklyStartLabel = durationType === "COUNT" ? "Data da 1ª parcela" : "Início";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    normalizeIncomeFormBeforeSubmit(event.currentTarget, tipoRecorrencia, durationType);
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <input name="recorrente" type="hidden" value={tipoRecorrencia === "NENHUMA" ? "false" : "true"} />
      <FieldGroup>
        <Field label="Nome"><StyledInput name="descricao" defaultValue={text(editing, "descricao")} required /></Field>
        <Field label="Valor"><MoneyInput name="valor" step="0.01" defaultValue={numberText(editing, "valor")} required /></Field>
      </FieldGroup>
      <Field fullWidth label="Descrição (opcional)">
        <Textarea
          className="min-h-20 resize-y"
          defaultValue={text(editing, "observacoes")}
          name="observacoes"
          placeholder="Ex.: Cliente ACME, depositado via PIX, NF pendente..."
        />
      </Field>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect
            name="tipoRecorrencia"
            onChange={(event) => setTipoRecorrencia(event.target.value)}
            value={tipoRecorrencia}
          >
            <option value="NENHUMA">Isolada</option>
            <option value="SEMANAL">Semanal</option>
            <option value="QUINZENAL">Quinzenal</option>
            <option value="MENSAL">Mensal</option>
            <option value="ANUAL">Anual</option>
          </StyledSelect>
        </Field>
        {tipoRecorrencia === "NENHUMA" ? (
          <Field label="Data"><StyledInput name="data" type="date" defaultValue={toDateInputValueFromIso(text(editing, "data"))} required /></Field>
        ) : null}
      </FieldGroup>
      <FieldGroup>
        {showGenericStart ? (
          <Field label={tipoRecorrencia === "SEMANAL" ? weeklyStartLabel : "Início"}>
            <StyledInput name="data" type="date" defaultValue={toDateInputValueFromIso(text(editing, "data"))} required />
          </Field>
        ) : null}
        {showMonthlyStart ? (
          <Field label="Início (mês)">
            <StyledInput
              defaultValue={toMonthInputValueFromIso(text(editing, "data"))}
              name="startMonth"
              required
              type="month"
            />
          </Field>
        ) : null}
        {tipoRecorrencia === "SEMANAL" ? (
          <Field label="Dia da semana">
            <StyledSelect name="diaRecorrencia" defaultValue={numberText(editing, "diaRecorrencia", String(fallbackWeekday))}>
              <option value="0">Domingo</option>
              <option value="1">Segunda</option>
              <option value="2">Terça</option>
              <option value="3">Quarta</option>
              <option value="4">Quinta</option>
              <option value="5">Sexta</option>
              <option value="6">Sábado</option>
            </StyledSelect>
          </Field>
        ) : null}
        {tipoRecorrencia === "QUINZENAL" || tipoRecorrencia === "MENSAL" ? (
          <Field label={tipoRecorrencia === "QUINZENAL" ? "Primeiro dia do ciclo" : "Dia do mês"}>
            <StyledInput name="diaRecorrencia" type="number" min="1" max="31" defaultValue={numberText(editing, "diaRecorrencia", String(fallbackDay))} required />
          </Field>
        ) : null}
        {tipoRecorrencia === "ANUAL" ? (
          <Field label="Dia">
            <StyledInput name="diaRecorrencia" type="number" min="1" max="31" defaultValue={numberText(editing, "diaRecorrencia", String(fallbackDay))} required />
          </Field>
        ) : null}
      </FieldGroup>
      {tipoRecorrencia === "ANUAL" ? (
        <Field label="Mês">
          <StyledInput name="mesRecorrencia" type="number" min="1" max="12" defaultValue={numberText(editing, "mesRecorrencia", String(fallbackMonth))} required />
        </Field>
      ) : null}
      {tipoRecorrencia !== "NENHUMA" ? (
        <>
          <Field label="Duração">
            <StyledSelect
              onChange={(event) => setDurationType(event.target.value)}
              value={durationType}
            >
              <option value="PERMANENT">Permanente</option>
              <option value="COUNT">Quantidade de recebimentos</option>
            </StyledSelect>
          </Field>
          {durationType === "COUNT" ? (
            <Field label="Quantidade">
              <StyledInput
                min="1"
                name="quantidadeRecorrencias"
                placeholder="Ex.: 2 parcelas"
                type="number"
                defaultValue={numberText(editing, "quantidadeRecorrencias")}
                required
              />
            </Field>
          ) : null}
        </>
      ) : null}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
