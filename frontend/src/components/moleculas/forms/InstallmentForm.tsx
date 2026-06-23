import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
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
import {
  normalizeInstallmentFormBeforeSubmit,
  numberText,
  text,
} from "@/components/moleculas/forms/form-utils";
import {
  syncInstallmentAmounts,
  type InstallmentAmountDriver,
} from "@/lib/installment-amounts";
import {
  apiFieldsToPurchaseDate,
  computeParcelaInicial,
  installmentSchedulePreview,
} from "@/lib/installment-schedule";
import type { PaymentMethod } from "@/lib/payment-method";
import type { Cartao, Categoria } from "@/types/domain";

function initialPurchaseDate(editing: Record<string, unknown>) {
  const dataInicio = text(editing, "dataInicio");
  if (!dataInicio) {
    return "";
  }

  const parcelaInicial = Number.parseInt(numberText(editing, "parcelaInicial", "1"), 10);
  return apiFieldsToPurchaseDate({
    dataInicio,
    parcelaInicial: Number.isInteger(parcelaInicial) && parcelaInicial >= 1 ? parcelaInicial : 1,
  });
}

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
  const [valorTotal, setValorTotal] = useState(() => numberText(editing, "valorTotal"));
  const [valorParcela, setValorParcela] = useState(() => numberText(editing, "valorParcela"));
  const [quantidadeParcelas, setQuantidadeParcelas] = useState(() =>
    numberText(editing, "quantidadeParcelas")
  );
  const [amountDriver, setAmountDriver] = useState<InstallmentAmountDriver>("total");
  const [dataCompra, setDataCompra] = useState(() => initialPurchaseDate(editing));
  const [parcelaInicial, setParcelaInicial] = useState(() => numberText(editing, "parcelaInicial", "1"));
  const [parcelaManual, setParcelaManual] = useState(false);
  const [cartaoId, setCartaoId] = useState(() => text(editing, "cartaoId"));

  const selectedCard = props.cards.find((card) => card.id === cartaoId);

  useEffect(() => {
    if (parcelaManual || !dataCompra || !quantidadeParcelas) {
      return;
    }

    setParcelaInicial(computeParcelaInicial(dataCompra, quantidadeParcelas));
  }, [dataCompra, quantidadeParcelas, parcelaManual]);

  const schedulePreview = useMemo(
    () =>
      installmentSchedulePreview({
        dataCompra,
        parcelaInicial,
        quantidadeParcelas,
        formaPagamento,
        diaFechamento: selectedCard?.diaFechamento,
      }),
    [cartaoId, dataCompra, formaPagamento, parcelaInicial, quantidadeParcelas, selectedCard?.diaFechamento]
  );

  function applyAmountSync(
    fields: { valorTotal: string; valorParcela: string; quantidadeParcelas: string },
    driver: InstallmentAmountDriver
  ) {
    const synced = syncInstallmentAmounts(fields, driver);
    setValorTotal(synced.valorTotal);
    setValorParcela(synced.valorParcela);
  }

  function handleTotalChange(event: ChangeEvent<HTMLInputElement>) {
    setAmountDriver("total");
    applyAmountSync(
      { valorTotal: event.target.value, valorParcela, quantidadeParcelas },
      "total"
    );
  }

  function handleParcelChange(event: ChangeEvent<HTMLInputElement>) {
    setAmountDriver("parcel");
    applyAmountSync(
      { valorTotal, valorParcela: event.target.value, quantidadeParcelas },
      "parcel"
    );
  }

  function handleParcelCountChange(event: ChangeEvent<HTMLInputElement>) {
    const nextCount = event.target.value;
    setParcelaManual(false);
    setQuantidadeParcelas(nextCount);
    applyAmountSync({ valorTotal, valorParcela, quantidadeParcelas: nextCount }, amountDriver);
  }

  function handleDataCompraChange(event: ChangeEvent<HTMLInputElement>) {
    setParcelaManual(false);
    setDataCompra(event.target.value);
  }

  function handleParcelaInicialChange(event: ChangeEvent<HTMLInputElement>) {
    setParcelaManual(true);
    setParcelaInicial(event.target.value);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (!dataCompra) {
      event.preventDefault();
      return;
    }

    normalizeInstallmentFormBeforeSubmit(event.currentTarget, { dataCompra, parcelaInicial });
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <Field label="Descrição"><StyledInput name="descricao" defaultValue={text(editing, "descricao")} required /></Field>
      <FieldGroup>
        <Field
          hint="Informe o total ou só o valor da parcela; o outro campo é calculado automaticamente."
          label="Valor total"
        >
          <MoneyInput
            name="valorTotal"
            onChange={handleTotalChange}
            required
            step="0.01"
            value={valorTotal}
          />
        </Field>
        <Field hint="Informe a parcela ou deixe que seja calculada a partir do total." label="Valor da parcela">
          <MoneyInput onChange={handleParcelChange} step="0.01" value={valorParcela} />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field label="Total de parcelas">
          <StyledInput
            min="1"
            name="quantidadeParcelas"
            onChange={handleParcelCountChange}
            required
            type="number"
            value={quantidadeParcelas}
          />
        </Field>
        <Field
          hint="Quando a compra foi feita. A parcela atual é calculada a partir daqui."
          label="Data da compra"
        >
          <StyledInput
            onChange={handleDataCompraChange}
            required
            type="date"
            value={dataCompra}
          />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field
          hint="Calculada pela data da compra. Ajuste se pagou adiantado ou atrasado."
          label="Parcela atual"
        >
          <StyledInput
            min="1"
            name="parcelaInicial"
            onChange={handleParcelaInicialChange}
            required
            type="number"
            value={parcelaInicial}
          />
        </Field>
      </FieldGroup>
      {schedulePreview ? (
        <p className="text-xs leading-snug text-muted-foreground">{schedulePreview}</p>
      ) : null}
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
        <Field label="Cartão">
          <input name="cartaoId" type="hidden" value={cartaoId} required />
          <CardSelect
            cards={props.cards}
            onChange={setCartaoId}
            required
            value={cartaoId}
          />
        </Field>
      ) : (
        <input name="cartaoId" type="hidden" value="" />
      )}
      <FormActions editing={Boolean(props.editing)} onCancel={props.onCancel} />
    </Form>
  );
}
