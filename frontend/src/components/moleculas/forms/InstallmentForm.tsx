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
  installmentAutoParcelaInicial,
  normalizeInstallmentFormBeforeSubmit,
  numberText,
  text,
  validateParcelaInicial,
} from "@/components/moleculas/forms/form-utils";
import {
  installmentRequiresCard,
  installmentShowPaymentDetails,
} from "@finances/shared-types";
import {
  installmentAmountsLeaveRemainder,
  syncInstallmentAmounts,
  type InstallmentAmountField,
} from "@/lib/installment-amounts";
import { toDateInputValue } from "@/lib/form-dates";
import {
  apiFieldsToPurchaseDate,
  buildInstallmentScheduleTable,
  computeParcelaInicial,
  installmentSchedulePreview,
} from "@/lib/installment-schedule";
import type { PaymentMethod } from "@/lib/payment-method";
import type { Cartao, Categoria } from "@/types/domain";

function initialPurchaseDate(editing: Record<string, unknown>) {
  const dataInicio = text(editing, "dataInicio");
  if (!dataInicio) {
    return toDateInputValue(new Date());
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
  const isEditing = Boolean(props.editing);
  const initialMethod = text(editing, "formaPagamento", "CARTAO") as PaymentMethod;
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>(
    initialMethod === "DINHEIRO" ? "DINHEIRO" : "CARTAO"
  );
  const [valorTotal, setValorTotal] = useState(() => numberText(editing, "valorTotal"));
  const [valorParcela, setValorParcela] = useState(() => numberText(editing, "valorParcela"));
  const [quantidadeParcelas, setQuantidadeParcelas] = useState(() =>
    numberText(editing, "quantidadeParcelas")
  );
  const [amountInputs, setAmountInputs] = useState<[InstallmentAmountField, InstallmentAmountField]>([
    "total",
    "count",
  ]);
  const [dataCompra, setDataCompra] = useState(() => initialPurchaseDate(editing));
  const [parcelaInicial, setParcelaInicial] = useState(() => numberText(editing, "parcelaInicial", "1"));
  const [parcelaManual, setParcelaManual] = useState(isEditing);
  const [cartaoId, setCartaoId] = useState(() => text(editing, "cartaoId"));
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedCard = props.cards.find((card) => card.id === cartaoId);
  const parcelTotal = Number.parseInt(quantidadeParcelas, 10);
  const parcelCurrent = Number.parseInt(parcelaInicial, 10);

  useEffect(() => {
    if (!installmentAutoParcelaInicial(isEditing) || parcelaManual || !dataCompra || !quantidadeParcelas) {
      return;
    }

    setParcelaInicial(computeParcelaInicial(dataCompra, quantidadeParcelas));
  }, [dataCompra, isEditing, quantidadeParcelas, parcelaManual]);

  const schedulePreview = useMemo(() => {
    if (installmentRequiresCard(formaPagamento) && !cartaoId) {
      return "Selecione um cartão para ver a fatura da parcela atual.";
    }

    return installmentSchedulePreview({
      dataCompra,
      parcelaInicial,
      quantidadeParcelas,
      formaPagamento,
      diaFechamento: selectedCard?.diaFechamento,
    });
  }, [cartaoId, dataCompra, formaPagamento, parcelaInicial, quantidadeParcelas, selectedCard?.diaFechamento]);

  const scheduleTable = useMemo(() => {
    if (!installmentRequiresCard(formaPagamento) || !selectedCard?.diaFechamento || !dataCompra) {
      return [];
    }

    return buildInstallmentScheduleTable({
      dataCompra,
      quantidadeParcelas,
      diaFechamento: selectedCard.diaFechamento,
    });
  }, [dataCompra, formaPagamento, quantidadeParcelas, selectedCard?.diaFechamento]);

  function commitAmounts(
    fields: { valorTotal: string; valorParcela: string; quantidadeParcelas: string },
    inputs: [InstallmentAmountField, InstallmentAmountField]
  ) {
    const derived = (["total", "parcel", "count"] as const).find((field) => !inputs.includes(field));
    if (!derived) {
      return;
    }

    const synced = syncInstallmentAmounts(fields, derived);
    setValorTotal(synced.valorTotal);
    setValorParcela(synced.valorParcela);
    setQuantidadeParcelas(synced.quantidadeParcelas);
    setAmountInputs(inputs);
  }

  function inputsAfterEdit(field: InstallmentAmountField): [InstallmentAmountField, InstallmentAmountField] {
    if (amountInputs.includes(field)) {
      return amountInputs;
    }

    return [amountInputs[1], field];
  }

  function handlePaymentMethodChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value === "DINHEIRO" ? "DINHEIRO" : "CARTAO";
    setFormaPagamento(next);
    if (next === "DINHEIRO") {
      setCartaoId("");
    }
  }

  function handleTotalChange(event: ChangeEvent<HTMLInputElement>) {
    const nextTotal = event.target.value;
    commitAmounts(
      { valorTotal: nextTotal, valorParcela, quantidadeParcelas },
      inputsAfterEdit("total")
    );
  }

  function handleParcelChange(event: ChangeEvent<HTMLInputElement>) {
    const nextParcel = event.target.value;
    commitAmounts(
      { valorTotal, valorParcela: nextParcel, quantidadeParcelas },
      inputsAfterEdit("parcel")
    );
  }

  function handleParcelCountChange(event: ChangeEvent<HTMLInputElement>) {
    const nextCount = event.target.value;
    if (!isEditing) {
      setParcelaManual(false);
    }
    commitAmounts(
      { valorTotal, valorParcela, quantidadeParcelas: nextCount },
      inputsAfterEdit("count")
    );
  }

  function handleDataCompraChange(event: ChangeEvent<HTMLInputElement>) {
    if (!isEditing) {
      setParcelaManual(false);
    }
    setDataCompra(event.target.value);
  }

  function handleParcelaInicialChange(event: ChangeEvent<HTMLInputElement>) {
    setParcelaManual(true);
    setParcelaInicial(event.target.value);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    setSubmitError(null);

    if (!dataCompra) {
      event.preventDefault();
      setSubmitError("Informe a data da compra.");
      return;
    }

    if (
      Number.isInteger(parcelTotal) &&
      parcelTotal >= 1 &&
      (!Number.isInteger(parcelCurrent) || !validateParcelaInicial(parcelCurrent, parcelTotal))
    ) {
      event.preventDefault();
      setSubmitError(`Parcela atual deve estar entre 1 e ${parcelTotal}.`);
      return;
    }

    if (installmentRequiresCard(formaPagamento) && !cartaoId) {
      event.preventDefault();
      setSubmitError("Selecione o cartão utilizado na compra.");
      return;
    }

    normalizeInstallmentFormBeforeSubmit(event.currentTarget, {
      dataCompra,
      parcelaInicial,
      formaPagamento,
    });
    props.onSubmit(event);
  }

  return (
    <Form key={text(editing, "id", "new")} onSubmit={handleSubmit}>
      <Field label="Descrição"><StyledInput name="descricao" defaultValue={text(editing, "descricao")} required /></Field>
      <FieldGroup>
        <Field hint="Altere dois valores; o terceiro é calculado." label="Valor total">
          <MoneyInput
            name="valorTotal"
            onChange={handleTotalChange}
            required
            step="0.01"
            value={valorTotal}
          />
        </Field>
        <Field
          hint={
            installmentAmountsLeaveRemainder(valorTotal, valorParcela, quantidadeParcelas)
              ? "A última parcela absorve a diferença de centavos."
              : undefined
          }
          label="Valor da parcela"
        >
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
            max={Number.isInteger(parcelTotal) && parcelTotal >= 1 ? parcelTotal : undefined}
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
      {scheduleTable.length > 0 ? (
        <div className="overflow-x-auto rounded-md border border-border text-xs">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left">
                <th className="px-2 py-1">Parcela</th>
                <th className="px-2 py-1">Cobrança</th>
                <th className="px-2 py-1">Fatura</th>
              </tr>
            </thead>
            <tbody>
              {scheduleTable.map((row) => (
                <tr className="border-b border-border/60 last:border-0" key={row.numero}>
                  <td className="px-2 py-1">{row.numero}</td>
                  <td className="px-2 py-1">{row.cobrancaLabel}</td>
                  <td className="px-2 py-1">{row.faturaLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {submitError ? <p className="text-sm text-destructive">{submitError}</p> : null}
      <FieldGroup>
        <Field label="Método de pagamento">
          <StyledSelect
            name="formaPagamento"
            onChange={handlePaymentMethodChange}
            required
            value={formaPagamento}
          >
            <option value="DINHEIRO">Dinheiro</option>
            <option value="CARTAO">Cartão</option>
          </StyledSelect>
        </Field>
        <Field label="Categoria"><CategorySelect categories={props.categories} defaultValue={text(editing, "categoriaId")} required /></Field>
      </FieldGroup>
      {installmentShowPaymentDetails(formaPagamento) ? (
        <Field label="Detalhes do pagamento">
          <StyledInput
            name="descricaoFormaPagamento"
            defaultValue={text(editing, "descricaoFormaPagamento")}
            placeholder="Ex.: PIX todo dia 10, débito automático..."
          />
        </Field>
      ) : null}
      {installmentRequiresCard(formaPagamento) ? (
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
      <FormActions editing={isEditing} onCancel={props.onCancel} />
    </Form>
  );
}
