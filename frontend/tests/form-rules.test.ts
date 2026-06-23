import { describe, expect, it } from "vitest";
import {
  canMarkInstallmentPayment,
  debtShowPaidStatus,
  debtShowRecurringFields,
  debtUsesPeriodPayments,
  installmentAutoParcelaInicial,
  installmentFilterShowCard,
  installmentParcelPaymentViaInvoice,
  installmentRequiresCard,
  installmentShowPaymentDetails,
  invoiceFieldEditable,
  invoiceIdentityLocked,
  validateParcelaInicial,
} from "@finances/shared-types";

describe("form-rules", () => {
  it("RN-130: card required only for card payment", () => {
    expect(installmentRequiresCard("CARTAO")).toBe(true);
    expect(installmentRequiresCard("DINHEIRO")).toBe(false);
  });

  it("RN-139: installment filter shows card only for CARTAO", () => {
    expect(installmentFilterShowCard("CARTAO")).toBe(true);
    expect(installmentFilterShowCard("DINHEIRO")).toBe(false);
    expect(installmentFilterShowCard("")).toBe(false);
  });

  it("RN-131: payment details only for cash", () => {
    expect(installmentShowPaymentDetails("DINHEIRO")).toBe(true);
    expect(installmentShowPaymentDetails("CARTAO")).toBe(false);
  });

  it("RN-133: auto parcela inicial only on create", () => {
    expect(installmentAutoParcelaInicial(false)).toBe(true);
    expect(installmentAutoParcelaInicial(true)).toBe(false);
  });

  it("RN-132: validates parcela inicial range", () => {
    expect(validateParcelaInicial(1, 12)).toBe(true);
    expect(validateParcelaInicial(12, 12)).toBe(true);
    expect(validateParcelaInicial(0, 12)).toBe(false);
    expect(validateParcelaInicial(13, 12)).toBe(false);
  });

  it("RN-140: card parcels pay via invoice", () => {
    expect(installmentParcelPaymentViaInvoice("CARTAO")).toBe(true);
    expect(installmentParcelPaymentViaInvoice("DINHEIRO")).toBe(false);
  });

  it("RN-134/135: debt recurring fields and paid status", () => {
    expect(debtShowRecurringFields(true)).toBe(true);
    expect(debtShowRecurringFields(false)).toBe(false);
    expect(debtShowPaidStatus(true)).toBe(false);
    expect(debtShowPaidStatus(false)).toBe(true);
    expect(debtUsesPeriodPayments(true)).toBe(true);
  });

  it("RN-136/137: invoice field editability", () => {
    expect(invoiceFieldEditable("valorEsperado", true)).toBe(false);
    expect(invoiceFieldEditable("cartaoId", true)).toBe(false);
    expect(invoiceFieldEditable("mes", true)).toBe(false);
    expect(invoiceFieldEditable("valorReal", true)).toBe(true);
    expect(invoiceIdentityLocked(true)).toBe(true);
    expect(invoiceIdentityLocked(false)).toBe(false);
  });

  it("RN-138: only cash installments can be marked paid in UI", () => {
    expect(canMarkInstallmentPayment("DINHEIRO")).toBe(true);
    expect(canMarkInstallmentPayment("CARTAO")).toBe(false);
    expect(canMarkInstallmentPayment(null)).toBe(false);
  });
});
