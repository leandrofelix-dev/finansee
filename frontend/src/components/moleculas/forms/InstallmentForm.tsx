import { useState, type FormEvent } from "react";
import {
  Field,
  FieldGroup,
  Form,
  FormActions,
  MoneyInput,
  StyledInput,
  StyledSelect,
} from "@/components/moleculas/FormControls";
import { CardSelect, CategorySelect } from "@/components/moleculas/forms/EntitySelects";
import { numberText, text } from "@/components/moleculas/forms/form-utils";
import { toDateInputValueFromIso } from "@/lib/form-dates";
import type { PaymentMethod } from "@/lib/payment-method";
import type { Cartao, Categoria } from "@/types/domain";

export function InstallmentForm(props: {
  cards: Cartao[];
  categories: Categoria[];
  editing: Record<string, unknown> | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const editing = props.editing ?? {};
  const initialMethod = text(editing, "formaPagamento", "CARTAO") as PaymentMethod;
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>(
    initialMethod === "DINHEIRO" ? "DINHEIRO" : "CARTAO"
  );

  return (
    <Form key={text(editing, "id", "new")} onSubmit={props.onSubmit}>
      <Field label="Descrição"><StyledInput name="descricao" defaultValue={text(editing, "descricao")} required /></Field>
      <FieldGroup>
        <Field label="Valor total"><MoneyInput name="valorTotal" step="0.01" defaultValue={numberText(editing, "valorTotal")} required /></Field>
        <Field label="Total de parcelas"><StyledInput name="quantidadeParcelas" type="number" min="1" defaultValue={numberText(editing, "quantidadeParcelas")} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field
          hint="Use 1 se começa agora. Ex.: 6 se já pagou cinco parcelas de doze."
          label="Parcela atual"
        >
          <StyledInput
            name="parcelaInicial"
            type="number"
            min="1"
            defaultValue={numberText(editing, "parcelaInicial", "1")}
          />
        </Field>
        <Field hint="Data de cobrança desta parcela." label="Início"><StyledInput name="dataInicio" type="date" defaultValue={toDateInputValueFromIso(text(editing, "dataInicio"))} required /></Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Método de pagamento">
          <StyledSelect
            name="formaPagamento"
            onChange={(event) => setFormaPagamento(event.target.value === "DINHEIRO" ? "DINHEIRO" : "CARTAO")}
            required
            value={formaPagamento}
          >
            <option value="DINHEIRO">Dinheiro</option>
            <option value="CARTAO">Cartão</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} required /></Field>
      </FieldGroup>
      <Field label="Detalhes">
        <StyledInput
          name="descricaoFormaPagamento"
          defaultValue={text(editing, "descricaoFormaPagamento")}
          placeholder="Ex.: PIX todo dia 10, débito automático, fatura do Nubank..."
        />
      </Field>
      {formaPagamento === "CARTAO" ? (
        <Field label="Cartão"><CardSelect cards={props.cards} defaultValue={text(editing, "cartaoId")} required /></Field>
      ) : (
        <input name="cartaoId" type="hidden" value="" />
      )}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
