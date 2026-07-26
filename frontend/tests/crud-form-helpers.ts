import type { FormEvent } from "react";
import { fireEvent, screen } from "@testing-library/react";

import type { Cartao, Categoria } from "@/types/domain";

export const IDS = {
  card: "11111111-1111-4111-8111-111111111111",
  category: "22222222-2222-4222-8222-222222222222",
  invoice: "33333333-3333-4333-8333-333333333333",
  installment: "44444444-4444-4444-8444-444444444444",
  income: "55555555-5555-4555-8555-555555555555",
  debt: "66666666-6666-4666-8666-666666666666",
  transaction: "77777777-7777-4777-8777-777777777777",
  fixedExpense: "88888888-8888-4888-8888-888888888888",
  patrimony: "99999999-9999-4999-8999-999999999999",
} as const;

export const sampleCard: Cartao = {
  id: IDS.card,
  nome: "Nubank",
  limite: 5000,
  diaFechamento: 5,
  diaVencimento: 12,
  cor: "#820AD1",
};

export const sampleCategory: Categoria = {
  id: IDS.category,
  nome: "Alimentação",
  cor: "#10b981",
  icone: "CircleDollarSign",
};

export function formToObject(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form).entries());
}

type FormField = {
  name: string;
  value: string;
  type?: string;
  disabled?: boolean;
};

export function buildForm(fields: FormField[]) {
  const form = document.createElement("form");

  for (const field of fields) {
    const input = document.createElement("input");
    input.name = field.name;
    input.value = field.value;
    input.type = field.type ?? "text";
    if (field.disabled) {
      input.disabled = true;
    }
    form.appendChild(input);
  }

  document.body.appendChild(form);
  return form;
}

export function cleanupForms() {
  document.body.innerHTML = "";
}

export function collectPayload(
  form: HTMLFormElement,
  normalize?: (form: HTMLFormElement) => void
) {
  normalize?.(form);
  return formToObject(form);
}

export function createSubmitCapture() {
  let payload: Record<string, FormDataEntryValue> = {};

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    payload = Object.fromEntries(new FormData(event.currentTarget).entries());
  }

  return {
    get payload() {
      return payload;
    },
    onSubmit,
  };
}

export function submitRenderedForm(container: HTMLElement) {
  const form = container.querySelector("form");
  if (!form) {
    throw new Error("Form not found in rendered container");
  }

  form.requestSubmit();
}

export function queryInForm(container: HTMLElement, selector: string) {
  const form = container.querySelector("form");
  if (!form) {
    throw new Error("Form not found in rendered container");
  }

  const element = form.querySelector(selector);
  if (!element) {
    throw new Error(`Missing ${selector} in form`);
  }

  return element;
}

export function fillFormField(container: HTMLElement, name: string, value: string) {
  const named = queryInForm(container, `[name="${name}"]`);

  // MoneyInput: named field is a hidden canonical amount; type digits into the display mask.
  if (named instanceof HTMLInputElement && named.dataset.slot === "money-canonical") {
    const display = named.parentElement?.querySelector<HTMLInputElement>('[data-slot="money-display"]');
    if (display) {
      const amount = Number.parseFloat(value);
      const digits = Number.isFinite(amount) ? String(Math.round(amount * 100)) : value.replace(/\D/g, "");
      fireEvent.change(display, { target: { value: digits } });
      return;
    }
  }

  fireEvent.change(named, { target: { value } });
}

export function selectFormOption(container: HTMLElement, optionText: string | RegExp, index = 0) {
  const form = container.querySelector("form");
  if (!form) {
    throw new Error("Form not found in rendered container");
  }

  const triggers = form.querySelectorAll('[data-slot="select-trigger"]');
  const trigger = triggers.item(index);
  if (!trigger) {
    throw new Error(`Select trigger at index ${index} not found`);
  }

  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("option", { name: optionText }));
}
