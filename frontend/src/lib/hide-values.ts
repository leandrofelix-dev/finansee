export const HIDE_VALUES_STORAGE_KEY = "finansee-hide-values";
export const HIDDEN_CURRENCY_MASK = "R$ ••••••";

let valuesHidden = false;

export function areValuesHidden() {
  return valuesHidden;
}

export function getStoredHideValues(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(HIDE_VALUES_STORAGE_KEY) === "true";
}

export function persistHideValues(hidden: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HIDE_VALUES_STORAGE_KEY, hidden ? "true" : "false");
}

export function applyHideValues(hidden: boolean) {
  valuesHidden = hidden;
  if (typeof document === "undefined") return;
  document.documentElement.dataset.hideValues = hidden ? "true" : "false";
}
