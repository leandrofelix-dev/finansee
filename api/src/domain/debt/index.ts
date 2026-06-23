import { parseLocalDateInput } from "../dates.js";
import { moneyAmount } from "../money.js";

export type DebtPayload = {
  descricao?: string;
  valor?: unknown;
  recorrente?: unknown;
  data?: string;
  diaVencimento?: unknown;
  categoriaId?: unknown;
  dataFim?: string | null;
  pago?: unknown;
};

function toBool(value: unknown) {
  if (value === true || value === "true" || value === 1 || value === "1") {
    return true;
  }
  return false;
}

function optionalId(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return String(value);
}

/** RN-134 / RN-135: recurring debts use period payments; isolated debts use `pago`. */
export function buildDebtData(body: DebtPayload) {
  const { descricao, valor, data, categoriaId } = body;

  if (!descricao || valor === undefined || !data) {
    throw new Error("Missing required fields");
  }

  const recorrente = toBool(body.recorrente);
  const parsedDate = parseLocalDateInput(data);
  if (!parsedDate) {
    throw new Error("Invalid date");
  }

  const diaVencimento =
    recorrente && body.diaVencimento !== undefined && body.diaVencimento !== ""
      ? Number.parseInt(String(body.diaVencimento), 10)
      : null;

  const dataFim =
    recorrente && body.dataFim
      ? parseLocalDateInput(String(body.dataFim))
      : null;

  return {
    descricao,
    valor: moneyAmount(valor as number),
    recorrente,
    data: parsedDate,
    diaVencimento,
    categoriaId: optionalId(categoriaId),
    dataFim,
    pago: recorrente ? false : toBool(body.pago),
  };
}
