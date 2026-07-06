import type { LucideIcon } from "lucide-react";
import { ArrowDownLeft, ArrowUpRight, Landmark } from "lucide-react";
import type { MovimentoPatrimonial } from "@/types/domain";

export const patrimonyMovementTypeLabels: Record<MovimentoPatrimonial["tipo"], string> = {
  APORTE: "Aporte",
  RETIRADA: "Retirada",
  AJUSTE_INICIAL: "Saldo inicial",
};

export function patrimonyMovementTypeLabel(tipo: MovimentoPatrimonial["tipo"]) {
  return patrimonyMovementTypeLabels[tipo];
}

export function patrimonyMovementTypeIcon(tipo: MovimentoPatrimonial["tipo"]): LucideIcon {
  if (tipo === "RETIRADA") return ArrowDownLeft;
  if (tipo === "AJUSTE_INICIAL") return Landmark;
  return ArrowUpRight;
}

export function patrimonyMovementTypeTone(
  tipo: MovimentoPatrimonial["tipo"]
): "success" | "warning" | "muted" | "danger" {
  if (tipo === "APORTE") return "success";
  if (tipo === "RETIRADA") return "danger";
  return "muted";
}
