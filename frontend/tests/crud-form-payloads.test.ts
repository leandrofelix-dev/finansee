import { describe, expect, it, afterEach } from "vitest";

import {
  createCartaoSchema,
  updateCartaoSchema,
} from "../../api/src/http/schemas/cartao.schema.js";
import {
  createCategoriaSchema,
  updateCategoriaSchema,
} from "../../api/src/http/schemas/categoria.schema.js";
import {
  createCompraParceladaSchema,
  updateCompraParceladaSchema,
} from "../../api/src/http/schemas/compraParcelada.schema.js";
import {
  createDespesaFixaSchema,
  updateDespesaFixaSchema,
} from "../../api/src/http/schemas/despesaFixa.schema.js";
import {
  updateDividaSchema,
} from "../../api/src/http/schemas/divida.schema.js";
import {
  createEntradaSchema,
  updateEntradaSchema,
} from "../../api/src/http/schemas/entrada.schema.js";
import {
  createFaturaSchema,
  updateFaturaSchema,
} from "../../api/src/http/schemas/fatura.schema.js";
import {
  createMovimentacaoSchema,
  updateMovimentacaoSchema,
} from "../../api/src/http/schemas/movimentacao.schema.js";
import {
  createPosicaoPatrimonialSchema,
  updatePosicaoPatrimonialSchema,
} from "../../api/src/http/schemas/posicaoPatrimonial.schema.js";
import {
  normalizeDebtFormBeforeSubmit,
  normalizeIncomeFormBeforeSubmit,
  normalizeInstallmentFormBeforeSubmit,
  normalizeInvoiceFormBeforeSubmit,
} from "@/components/moleculas/forms/form-utils";

import { IDS, buildForm, cleanupForms, collectPayload } from "./crud-form-helpers.js";

afterEach(() => {
  cleanupForms();
});

describe("CRUD form payload normalization", () => {
  describe("invoices", () => {
    it("keeps identity fields on update so API validation passes", () => {
      const form = buildForm([
        { name: "cartaoId", value: IDS.card, type: "hidden" },
        { name: "mes", value: "6", type: "hidden" },
        { name: "ano", value: "2026", type: "hidden" },
        { name: "valorReal", value: "1600.50" },
        { name: "valorRealManual", value: "true" },
        { name: "status", value: "ABERTA" },
      ]);

      const payload = collectPayload(form, normalizeInvoiceFormBeforeSubmit);

      expect(() => updateFaturaSchema.parse(payload)).not.toThrow();
      expect(payload).toMatchObject({
        cartaoId: IDS.card,
        mes: "6",
        ano: "2026",
        valorReal: "1600.50",
        status: "ABERTA",
        valorRealManual: "true",
      });
    });

    it("does not send computed valorEsperado on update", () => {
      const form = buildForm([
        { name: "cartaoId", value: IDS.card, type: "hidden" },
        { name: "mes", value: "6", type: "hidden" },
        { name: "ano", value: "2026", type: "hidden" },
        { name: "valorReal", value: "1500" },
        { name: "valorEsperado", value: "1400" },
        { name: "valorRealManual", value: "true" },
        { name: "status", value: "ABERTA" },
      ]);

      const payload = collectPayload(form, normalizeInvoiceFormBeforeSubmit);

      expect(payload.valorEsperado).toBeUndefined();
      expect(() => updateFaturaSchema.parse(payload)).not.toThrow();
    });

    it("create payload satisfies schema", () => {
      const form = buildForm([
        { name: "cartaoId", value: IDS.card },
        { name: "mes", value: "7" },
        { name: "ano", value: "2026" },
        { name: "valorReal", value: "900" },
        { name: "valorRealManual", value: "true" },
        { name: "status", value: "ABERTA" },
      ]);

      const payload = collectPayload(form, normalizeInvoiceFormBeforeSubmit);
      expect(() => createFaturaSchema.parse(payload)).not.toThrow();
    });
  });

  describe("debts", () => {
    it("removes recurring-only fields for isolated debts", () => {
      const form = buildForm([
        { name: "descricao", value: "Empréstimo" },
        { name: "valor", value: "500" },
        { name: "data", value: "2026-06-15" },
        { name: "recorrente", value: "false" },
        { name: "categoriaId", value: IDS.category },
        { name: "diaVencimento", value: "10" },
        { name: "dataFim", value: "2026-12-31" },
        { name: "pago", value: "false" },
      ]);

      const payload = collectPayload(form, (currentForm) => normalizeDebtFormBeforeSubmit(currentForm, false));

      expect(payload.diaVencimento).toBeUndefined();
      expect(payload.dataFim).toBeUndefined();
      expect(payload.pago).toBe("false");
      expect(() => updateDividaSchema.parse(payload)).not.toThrow();
    });

    it("removes pago for recurring debts", () => {
      const form = buildForm([
        { name: "descricao", value: "Aluguel" },
        { name: "valor", value: "1800" },
        { name: "data", value: "2026-01-01" },
        { name: "recorrente", value: "true" },
        { name: "categoriaId", value: IDS.category },
        { name: "diaVencimento", value: "5" },
        { name: "pago", value: "false" },
      ]);

      const payload = collectPayload(form, (currentForm) => normalizeDebtFormBeforeSubmit(currentForm, true));

      expect(payload.pago).toBeUndefined();
      expect(payload.diaVencimento).toBe("5");
      expect(() => updateDividaSchema.parse(payload)).not.toThrow();
    });
  });

  describe("installments", () => {
    it("adds dataInicio and keeps cartaoId for card purchases", () => {
      const form = buildForm([
        { name: "descricao", value: "Notebook" },
        { name: "valorTotal", value: "3000" },
        { name: "quantidadeParcelas", value: "10" },
        { name: "parcelaInicial", value: "1" },
        { name: "formaPagamento", value: "CARTAO" },
        { name: "cartaoId", value: IDS.card, type: "hidden" },
        { name: "categoriaId", value: IDS.category },
      ]);

      const payload = collectPayload(form, (currentForm) =>
        normalizeInstallmentFormBeforeSubmit(currentForm, {
          dataCompra: "2026-01-28",
          parcelaInicial: "1",
          formaPagamento: "CARTAO",
        })
      );

      expect(payload.dataInicio).toBeTruthy();
      expect(payload.cartaoId).toBe(IDS.card);
      expect(payload.descricaoFormaPagamento).toBeUndefined();
      expect(() => updateCompraParceladaSchema.parse(payload)).not.toThrow();
    });

    it("removes cartaoId for cash purchases", () => {
      const form = buildForm([
        { name: "descricao", value: "Curso" },
        { name: "valorTotal", value: "1200" },
        { name: "quantidadeParcelas", value: "6" },
        { name: "parcelaInicial", value: "1" },
        { name: "formaPagamento", value: "DINHEIRO" },
        { name: "cartaoId", value: "", type: "hidden" },
        { name: "categoriaId", value: IDS.category },
        { name: "descricaoFormaPagamento", value: "PIX" },
      ]);

      const payload = collectPayload(form, (currentForm) =>
        normalizeInstallmentFormBeforeSubmit(currentForm, {
          dataCompra: "2026-03-10",
          parcelaInicial: "1",
          formaPagamento: "DINHEIRO",
        })
      );

      expect(payload.cartaoId).toBeUndefined();
      expect(payload.descricaoFormaPagamento).toBe("PIX");
      expect(() => createCompraParceladaSchema.parse(payload)).not.toThrow();
    });
  });

  describe("incomes", () => {
    it("removes date fields for permanent monthly income", () => {
      const form = buildForm([
        { name: "descricao", value: "Salário" },
        { name: "valor", value: "8000" },
        { name: "recorrente", value: "true", type: "hidden" },
        { name: "tipoRecorrencia", value: "MENSAL" },
        { name: "diaRecorrencia", value: "5" },
        { name: "startMonth", value: "2026-06" },
        { name: "data", value: "2026-06-05" },
        { name: "quantidadeRecorrencias", value: "12" },
        { name: "dataFim", value: "2026-12-31" },
      ]);

      const payload = collectPayload(form, (currentForm) =>
        normalizeIncomeFormBeforeSubmit(currentForm, "MENSAL", "PERMANENT")
      );

      expect(payload.data).toBeUndefined();
      expect(payload.quantidadeRecorrencias).toBeUndefined();
      expect(payload.dataFim).toBeUndefined();
      expect(() => updateEntradaSchema.parse(payload)).not.toThrow();
    });

    it("derives data for counted monthly income", () => {
      const form = buildForm([
        { name: "descricao", value: "Freela" },
        { name: "valor", value: "2500" },
        { name: "recorrente", value: "true", type: "hidden" },
        { name: "tipoRecorrencia", value: "MENSAL" },
        { name: "diaRecorrencia", value: "31" },
        { name: "startMonth", value: "2026-02" },
        { name: "quantidadeRecorrencias", value: "3" },
      ]);

      const payload = collectPayload(form, (currentForm) =>
        normalizeIncomeFormBeforeSubmit(currentForm, "MENSAL", "COUNT")
      );

      expect(payload.data).toBe("2026-02-28");
      expect(payload.quantidadeRecorrencias).toBe("3");
      expect(() => createEntradaSchema.parse(payload)).not.toThrow();
    });

    it("keeps data for isolated income", () => {
      const form = buildForm([
        { name: "descricao", value: "Bônus" },
        { name: "valor", value: "1000" },
        { name: "recorrente", value: "false", type: "hidden" },
        { name: "tipoRecorrencia", value: "NENHUMA" },
        { name: "data", value: "2026-06-20" },
      ]);

      const payload = collectPayload(form, (currentForm) =>
        normalizeIncomeFormBeforeSubmit(currentForm, "NENHUMA", "PERMANENT")
      );

      expect(payload.data).toBe("2026-06-20");
      expect(() => createEntradaSchema.parse(payload)).not.toThrow();
    });
  });

  describe("forms without normalizers", () => {
    it("cards payload satisfies update schema", () => {
      const payload = {
        nome: "Inter",
        limite: "3000",
        diaFechamento: "10",
        diaVencimento: "17",
        cor: "#FF7A00",
      };

      expect(() => updateCartaoSchema.parse(payload)).not.toThrow();
      expect(() => createCartaoSchema.parse(payload)).not.toThrow();
    });

    it("categories payload satisfies update schema", () => {
      const payload = {
        nome: "Transporte",
        cor: "#2563eb",
        icone: "Car",
        percentualAlocacao: "15",
        limiteMaximo: "800",
      };

      expect(() => updateCategoriaSchema.parse(payload)).not.toThrow();
      expect(() => createCategoriaSchema.parse(payload)).not.toThrow();
    });

    it("transactions payload satisfies update schema", () => {
      const payload = {
        descricao: "Mercado",
        valor: "245.90",
        data: "2026-06-18",
        tipo: "SAIDA",
        categoriaId: IDS.category,
      };

      expect(() => updateMovimentacaoSchema.parse(payload)).not.toThrow();
      expect(() => createMovimentacaoSchema.parse(payload)).not.toThrow();
    });

    it("fixed expenses payload satisfies update schema", () => {
      const payload = {
        descricao: "Internet",
        valor: "119.90",
        margemVariacao: "5",
        tipoRecorrencia: "MENSAL",
        diaRecorrencia: "10",
        categoriaId: IDS.category,
        dataInicio: "2026-01-01",
        ativo: "true",
        reservaEmergencia: "false",
      };

      expect(() => updateDespesaFixaSchema.parse(payload)).not.toThrow();
      expect(() => createDespesaFixaSchema.parse(payload)).not.toThrow();
    });

    it("patrimony payload satisfies update schema", () => {
      const payload = {
        descricao: "Reserva Nubank",
        valor: "15000",
        tipo: "RESERVA_EMERGENCIA",
      };

      expect(() => updatePosicaoPatrimonialSchema.parse(payload)).not.toThrow();
      expect(() => createPosicaoPatrimonialSchema.parse(payload)).not.toThrow();
    });
  });
});
