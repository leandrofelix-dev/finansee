import type { TipoPatrimonio } from "@finances/shared-types";

export const patrimonyTypeLabels: Record<TipoPatrimonio, string> = {
  RESERVA_EMERGENCIA: "Reserva de emergência",
  OUTRO_INVESTIMENTO: "Outro investimento",
};

export function patrimonyTypeLabel(tipo: TipoPatrimonio) {
  return patrimonyTypeLabels[tipo];
}
