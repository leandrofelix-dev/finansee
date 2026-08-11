import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  createCartaoSchema,
  updateCartaoSchema,
} from "../../api/src/http/schemas/cartao.schema.js";
import {
  createCategoriaSchema,
  updateCategoriaSchema,
} from "../../api/src/http/schemas/categoria.schema.js";
import {
  updateCompraParceladaSchema,
} from "../../api/src/http/schemas/compraParcelada.schema.js";
import {
  updateDespesaFixaSchema,
} from "../../api/src/http/schemas/despesaFixa.schema.js";
import {
  createDividaSchema,
  updateDividaSchema,
} from "../../api/src/http/schemas/divida.schema.js";
import {
  createEntradaSchema,
  updateEntradaSchema,
} from "../../api/src/http/schemas/entrada.schema.js";
import {
  updateFaturaSchema,
} from "../../api/src/http/schemas/fatura.schema.js";
import {
  updateMovimentacaoSchema,
} from "../../api/src/http/schemas/movimentacao.schema.js";
import {
  createPosicaoPatrimonialSchema,
  updatePosicaoPatrimonialSchema,
} from "../../api/src/http/schemas/posicaoPatrimonial.schema.js";
import { CardForm } from "@/components/moleculas/forms/CardForm";
import { CategoryForm } from "@/components/moleculas/forms/CategoryForm";
import { DebtForm } from "@/components/moleculas/forms/DebtForm";
import { FixedExpenseForm } from "@/components/moleculas/forms/FixedExpenseForm";
import { IncomeForm } from "@/components/moleculas/forms/IncomeForm";
import { InstallmentForm } from "@/components/moleculas/forms/InstallmentForm";
import { InvoiceForm } from "@/components/moleculas/forms/InvoiceForm";
import { PatrimonyForm } from "@/components/moleculas/forms/PatrimonyForm";
import { TransactionForm } from "@/components/moleculas/forms/TransactionForm";

import {
  IDS,
  createSubmitCapture,
  fillFormField,
  sampleCard,
  sampleCategory,
  submitRenderedForm,
} from "./crud-form-helpers.js";

afterEach(() => {
  cleanup();
});

function expectValidPayload<T>(schema: { parse: (value: unknown) => T }, payload: Record<string, FormDataEntryValue>) {
  expect(() => schema.parse(payload)).not.toThrow();
}

describe("CRUD form components", () => {
  describe("cards", () => {
    it("create payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(<CardForm editing={null} onCancel={() => {}} onSubmit={capture.onSubmit} />);

      fillFormField(container, "nome", "Inter");
      fillFormField(container, "limite", "3000");
      fillFormField(container, "diaFechamento", "10");
      fillFormField(container, "diaVencimento", "17");
      submitRenderedForm(container);

      expectValidPayload(createCartaoSchema, capture.payload);
    });

    it("update payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <CardForm
          editing={{
            id: IDS.card,
            nome: "Nubank",
            limite: 5000,
            diaFechamento: 5,
            diaVencimento: 12,
            cor: "#820AD1",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "limite", "5200");
      submitRenderedForm(container);

      expectValidPayload(updateCartaoSchema, capture.payload);
      expect(capture.payload.nome).toBe("Nubank");
    });
  });

  describe("categories", () => {
    it("create payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(<CategoryForm editing={null} onCancel={() => {}} onSubmit={capture.onSubmit} />);

      fillFormField(container, "nome", "Transporte");
      submitRenderedForm(container);

      expectValidPayload(createCategoriaSchema, capture.payload);
      expect(capture.payload.nome).toBe("Transporte");
      expect(capture.payload.icone).toBeTruthy();
      expect(capture.payload.cor).toBeTruthy();
    });

    it("update payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <CategoryForm
          editing={{
            id: IDS.category,
            nome: "Alimentação",
            cor: "#10b981",
            icone: "CircleDollarSign",
            limiteMaximo: 900,
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "nome", "Mercado");
      submitRenderedForm(container);

      expectValidPayload(updateCategoriaSchema, capture.payload);
      expect(capture.payload.nome).toBe("Mercado");
    });
  });

  describe("incomes", () => {
    it("create isolated income payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(<IncomeForm editing={null} onCancel={() => {}} onSubmit={capture.onSubmit} />);

      fillFormField(container, "descricao", "Bônus");
      fillFormField(container, "valor", "1500");
      fillFormField(container, "data", "2026-06-20");
      submitRenderedForm(container);

      expectValidPayload(createEntradaSchema, capture.payload);
      expect(capture.payload.descricao).toBe("Bônus");
      expect(capture.payload.data).toBe("2026-06-20");
    });

    it("update monthly income payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <IncomeForm
          editing={{
            id: IDS.income,
            descricao: "Salário",
            valor: 8000,
            tipoRecorrencia: "MENSAL",
            recorrente: true,
            diaRecorrencia: 5,
            data: "2026-06-05",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valor", "8500");
      submitRenderedForm(container);

      expectValidPayload(updateEntradaSchema, capture.payload);
      expect(capture.payload.valor).toBe("8500");
    });
  });

  describe("transactions", () => {
    it("update payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <TransactionForm
          categories={[sampleCategory]}
          editing={{
            id: IDS.transaction,
            descricao: "Farmácia",
            valor: 80,
            data: "2026-06-01",
            tipo: "SAIDA",
            categoriaId: IDS.category,
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valor", "95.50");
      submitRenderedForm(container);

      expectValidPayload(updateMovimentacaoSchema, capture.payload);
      expect(capture.payload.categoriaId).toBe(IDS.category);
      expect(capture.payload.descricao).toBe("Farmácia");
    });
  });

  describe("fixed expenses", () => {
    it("update payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <FixedExpenseForm
          categories={[sampleCategory]}
          editing={{
            id: IDS.fixedExpense,
            descricao: "Aluguel",
            valor: 1800,
            tipoRecorrencia: "MENSAL",
            diaRecorrencia: 5,
            categoriaId: IDS.category,
            ativo: true,
            reservaEmergencia: false,
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valor", "1900");
      submitRenderedForm(container);

      expectValidPayload(updateDespesaFixaSchema, capture.payload);
      expect(capture.payload.categoriaId).toBe(IDS.category);
    });
  });

  describe("installments", () => {
    it("update card installment payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <InstallmentForm
          cards={[sampleCard]}
          categories={[sampleCategory]}
          editing={{
            id: IDS.installment,
            descricao: "Notebook",
            valorTotal: 3000,
            quantidadeParcelas: 10,
            parcelaInicial: 1,
            dataInicio: "2026-01-28",
            formaPagamento: "CARTAO",
            cartaoId: IDS.card,
            categoriaId: IDS.category,
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valorTotal", "3100");
      submitRenderedForm(container);

      expectValidPayload(updateCompraParceladaSchema, capture.payload);
      expect(capture.payload.cartaoId).toBe(IDS.card);
      expect(capture.payload.dataInicio).toBeTruthy();
    });

    it("update cash installment payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <InstallmentForm
          cards={[sampleCard]}
          categories={[sampleCategory]}
          editing={{
            id: IDS.installment,
            descricao: "Curso",
            valorTotal: 1200,
            quantidadeParcelas: 6,
            parcelaInicial: 1,
            dataInicio: "2026-03-10",
            formaPagamento: "DINHEIRO",
            categoriaId: IDS.category,
            descricaoFormaPagamento: "PIX",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valorTotal", "1300");
      submitRenderedForm(container);

      expectValidPayload(updateCompraParceladaSchema, capture.payload);
      expect(capture.payload.cartaoId).toBeUndefined();
      expect(capture.payload.descricaoFormaPagamento).toBe("PIX");
    });
  });

  describe("invoices", () => {
    it("update payload keeps identity fields after manual value change", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <InvoiceForm
          cards={[sampleCard]}
          editing={{
            id: IDS.invoice,
            cartaoId: IDS.card,
            mes: 6,
            ano: 2026,
            valorReal: 1500,
            valorEsperado: 1400,
            valorRealManual: true,
            status: "ABERTA",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valorReal", "1650.75");
      submitRenderedForm(container);

      expectValidPayload(updateFaturaSchema, capture.payload);
      expect(capture.payload).toMatchObject({
        cartaoId: IDS.card,
        mes: "6",
        ano: "2026",
        valorReal: "1650.75",
        status: "ABERTA",
        valorRealManual: "true",
      });
      expect(capture.payload.valorEsperado).toBeUndefined();
    });

    it("marks amount as manual when edited from projected value", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <InvoiceForm
          cards={[sampleCard]}
          editing={{
            id: IDS.invoice,
            cartaoId: IDS.card,
            mes: 6,
            ano: 2026,
            valorReal: 1400,
            valorEsperado: 1400,
            valorRealManual: false,
            status: "ABERTA",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valorReal", "1550");
      submitRenderedForm(container);

      expect(capture.payload).toMatchObject({
        valorReal: "1550",
        valorRealManual: "true",
      });
    });

    it("reverts to projected expenses and clears manual override", () => {
      const capture = createSubmitCapture();
      const { container, getByRole } = render(
        <InvoiceForm
          cards={[sampleCard]}
          editing={{
            id: IDS.invoice,
            cartaoId: IDS.card,
            mes: 6,
            ano: 2026,
            valorReal: 1650,
            valorEsperado: 1400,
            valorRealManual: true,
            status: "ABERTA",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fireEvent.click(getByRole("button", { name: /reverter para gastos previstos/i }));
      submitRenderedForm(container);

      expect(capture.payload).toMatchObject({
        valorReal: "1400",
        valorRealManual: "false",
      });
    });
  });

  describe("debts", () => {
    it("create isolated debt payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <DebtForm categories={[sampleCategory]} editing={null} onCancel={() => {}} onSubmit={capture.onSubmit} />
      );

      fillFormField(container, "descricao", "Empréstimo");
      fillFormField(container, "valor", "500");
      fillFormField(container, "data", "2026-06-15");
      submitRenderedForm(container);

      expectValidPayload(createDividaSchema, capture.payload);
      expect(capture.payload.pago).toBeTruthy();
      expect(capture.payload.diaVencimento).toBeUndefined();
    });

    it("update recurring debt payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <DebtForm
          categories={[sampleCategory]}
          editing={{
            id: IDS.debt,
            descricao: "Aluguel",
            valor: 1800,
            recorrente: true,
            data: "2026-01-01",
            diaVencimento: 5,
            categoriaId: IDS.category,
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valor", "1900");
      submitRenderedForm(container);

      expectValidPayload(updateDividaSchema, capture.payload);
      expect(capture.payload.pago).toBeUndefined();
      expect(capture.payload.diaVencimento).toBe("5");
    });
  });

  describe("patrimony", () => {
    it("create payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(<PatrimonyForm editing={null} onCancel={() => {}} onSubmit={capture.onSubmit} />);

      fillFormField(container, "descricao", "Reserva Nubank");
      fillFormField(container, "valor", "15000");
      submitRenderedForm(container);

      expectValidPayload(createPosicaoPatrimonialSchema, capture.payload);
    });

    it("update payload satisfies API schema", () => {
      const capture = createSubmitCapture();
      const { container } = render(
        <PatrimonyForm
          editing={{
            id: IDS.patrimony,
            descricao: "Tesouro Selic",
            valor: 20000,
            tipo: "OUTRO_INVESTIMENTO",
          }}
          onCancel={() => {}}
          onSubmit={capture.onSubmit}
        />
      );

      fillFormField(container, "valor", "21500");
      submitRenderedForm(container);

      expectValidPayload(updatePosicaoPatrimonialSchema, capture.payload);
      expect(capture.payload.descricao).toBe("Tesouro Selic");
    });
  });
});
