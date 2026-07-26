import { useState, type FormEvent } from "react";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  PercentInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { CategorySelect } from "@/components/moleculas/forms/EntitySelects";
import { booleanText, numberText, text } from "@/components/moleculas/forms/form-utils";
import { formatCurrency } from "@/components/moleculas/TableColumns";
import { toDateInputValueFromIso } from "@/lib/form-dates";
import type { Categoria } from "@/types/domain";
import styles from "@/components/templates/FinanceDashboard.module.css";

export function FixedExpenseForm(props: {
  categories: Categoria[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialType = text(editing, "tipoRecorrencia", "MENSAL");
  const initialAmount = numberText(editing, "valor");
  const initialVariationMargin = numberText(editing, "margemVariacao", "0");
  const [tipoRecorrencia, setTipoRecorrencia] = useState(initialType);
  const [amountPreviewValue, setAmountPreviewValue] = useState(initialAmount);
  const [variationPreviewValue, setVariationPreviewValue] = useState(initialVariationMargin);
  const fallbackDate = text(editing, "dataInicio");
  const fallbackDay = numberText(
    editing,
    "diaRecorrencia",
    numberText(editing, "diaVencimento", fallbackDate ? String(new Date(fallbackDate).getDate()) : String(new Date().getDate()))
  );
  const fallbackWeekday = numberText(
    editing,
    "diaRecorrencia",
    fallbackDate ? String(new Date(fallbackDate).getDay()) : String(new Date().getDay())
  );
  const fallbackMonth = numberText(
    editing,
    "mesRecorrencia",
    fallbackDate ? String(new Date(fallbackDate).getMonth() + 1) : String(new Date().getMonth() + 1)
  );
  const amountPreview = Number(amountPreviewValue);
  const variationPreview = Number(variationPreviewValue);
  const hasVariationPreview =
    Number.isFinite(amountPreview) && amountPreview > 0 && Number.isFinite(variationPreview) && variationPreview > 0;
  const lowerPreview = amountPreview * (1 - variationPreview / 100);
  const upperPreview = amountPreview * (1 + variationPreview / 100);

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição">
        <StyledInput name="descricao" defaultValue={text(editing, "descricao")} required />
      </Field>
      <FieldGroup>
        <Field label="Valor">
          <MoneyInput
            name="valor"
            onChange={(event) => setAmountPreviewValue(event.target.value)}
            step="0.01"
            value={amountPreviewValue}
            required
          />
        </Field>
        <Field label="Margem de variação">
          <PercentInput
            name="margemVariacao"
            onChange={(event) => setVariationPreviewValue(event.target.value)}
            step="0.1"
            value={variationPreviewValue}
          />
        </Field>
      </FieldGroup>
      <div className={styles.variationInlinePreview}>
        {hasVariationPreview
          ? `Varia entre ${formatCurrency(lowerPreview)} e ${formatCurrency(upperPreview)}`
          : "Informe valor e margem para ver a variação"}
      </div>
      <FieldGroup>
        <Field label="Recorrência">
          <StyledSelect
            name="tipoRecorrencia"
            onChange={(event) => setTipoRecorrencia(event.target.value)}
            value={tipoRecorrencia}
          >
            <option value="SEMANAL">Semanal</option>
            <option value="QUINZENAL">Quinzenal</option>
            <option value="MENSAL">Mensal</option>
            <option value="ANUAL">Anual</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria">
          <CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} required />
        </Field>
      </FieldGroup>
      <FieldGroup>
        {tipoRecorrencia === "SEMANAL" ? (
          <Field label="Dia da semana">
            <StyledSelect name="diaRecorrencia" defaultValue={fallbackWeekday}>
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
            <StyledInput name="diaRecorrencia" type="number" min="1" max="31" defaultValue={fallbackDay} required />
          </Field>
        ) : null}
        {tipoRecorrencia === "ANUAL" ? (
          <>
            <Field label="Dia">
              <StyledInput name="diaRecorrencia" type="number" min="1" max="31" defaultValue={fallbackDay} required />
            </Field>
            <Field label="Mês">
              <StyledInput name="mesRecorrencia" type="number" min="1" max="12" defaultValue={fallbackMonth} required />
            </Field>
          </>
        ) : null}
      </FieldGroup>
      <FieldGroup>
        <Field label="Início opcional">
          <StyledInput
            defaultToToday={false}
            defaultValue={toDateInputValueFromIso(text(editing, "dataInicio"))}
            name="dataInicio"
            type="date"
          />
        </Field>
        <Field label="Fim opcional">
          <StyledInput
            defaultToToday={false}
            defaultValue={toDateInputValueFromIso(text(editing, "dataFim"))}
            name="dataFim"
            type="date"
          />
        </Field>
      </FieldGroup>
      <Field label="Status">
        <StyledSelect name="ativo" defaultValue={booleanText(editing, "ativo", "true")}>
          <option value="true">Ativo</option>
          <option value="false">Inativo</option>
        </StyledSelect>
      </Field>
      <Field label="Reserva de emergência">
        <StyledSelect name="reservaEmergencia" defaultValue={booleanText(editing, "reservaEmergencia", "false")}>
          <option value="false">Não</option>
          <option value="true">Sim — prioridade no fluxo mensal</option>
        </StyledSelect>
      </Field>
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
