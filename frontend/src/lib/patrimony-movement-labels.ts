import type { MovimentoPatrimonial } from "@/types/domain";

export const patrimonyMovementTypeLabels: Record<MovimentoPatrimonial["tipo"], string> = {
  APORTE: "Aporte",
  RETIRADA: "Retirada",
  AJUSTE_INICIAL: "Saldo inicial",
};

export function patrimonyMovementTypeLabel(tipo: MovimentoPatrimonial["tipo"]) {
  return patrimonyMovementTypeLabels[tipo];
}
