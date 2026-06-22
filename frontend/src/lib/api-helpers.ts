export {
  apiFetchJson,
  apiPath,
  apiUpload,
  resolveAssetUrl,
} from "@/lib/api-client";

import { formatDate } from "@/lib/format";

export function incomeRecurrenceLabel(income: {
  recorrente: boolean;
  data: string;
  recurrenceLabel?: string;
  tipoRecorrencia?: string | null;
  diaRecorrencia?: number | null;
  mesRecorrencia?: number | null;
  quantidadeRecorrencias?: number | null;
  dataFim?: string | null;
}) {
  if (!income.recorrente) {
    return `Isolada · ${formatDate(income.data)}`;
  }

  if (income.recurrenceLabel) return income.recurrenceLabel;

  const type = income.tipoRecorrencia ?? "MENSAL";
  const day = income.diaRecorrencia ?? new Date(income.data).getDate();
  const month = income.mesRecorrencia ?? new Date(income.data).getMonth() + 1;

  let label = `Mensal · dia ${day}`;

  if (type === "SEMANAL" || type === "WEEKLY") {
    const weekdays = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    label = `Semanal · ${weekdays[day] ?? "dia inválido"}`;
  } else if (type === "QUINZENAL" || type === "BIWEEKLY") {
    label = `Quinzenal · dias ${day} e ${Math.min(day + 14, 31)}`;
  } else if (type === "ANUAL" || type === "YEARLY") {
    label = `Anual · ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
  }

  if (income.quantidadeRecorrencias) {
    const parcels =
      income.quantidadeRecorrencias === 1
        ? "1 parcela"
        : `${income.quantidadeRecorrencias} parcelas`;
    return `${label} · ${parcels}`;
  }
  if (income.dataFim) return `${label} · até ${new Date(income.dataFim).toLocaleDateString("pt-BR")}`;
  return label;
}
