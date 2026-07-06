import type { TipoMovimentoPatrimonio, TipoPatrimonio } from "@prisma/client";
import { prisma } from "../../infrastructure/prisma/client.js";
import { moneyAmount, toMoneyDecimal } from "../money.js";

export type PatrimonyMovementInput = {
  escopo: TipoPatrimonio;
  tipo: TipoMovimentoPatrimonio;
  valor: number;
  data: Date;
  descricao: string;
};

export type ReserveEvolutionPoint = {
  data: string;
  mes: string;
  saldo: number;
  label?: string;
  variacao?: number;
};

const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });
const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

export function movementDelta(tipo: TipoMovimentoPatrimonio, valor: number) {
  return tipo === "RETIRADA" ? -valor : valor;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export async function listPatrimonyMovements(
  userId: string,
  escopo: TipoPatrimonio,
  options: { from?: Date; to?: Date } = {}
) {
  return prisma.movimentoPatrimonial.findMany({
    where: {
      usuarioId: userId,
      escopo,
      ...(options.from || options.to
        ? {
            data: {
              ...(options.from ? { gte: options.from } : {}),
              ...(options.to ? { lte: options.to } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ data: "desc" }, { criadoEm: "desc" }],
  });
}

export async function getPatrimonyBalance(
  userId: string,
  escopo: TipoPatrimonio,
  excludeMovementId?: string
) {
  const movements = await prisma.movimentoPatrimonial.findMany({
    where: {
      usuarioId: userId,
      escopo,
      ...(excludeMovementId ? { id: { not: excludeMovementId } } : {}),
    },
    orderBy: [{ data: "asc" }, { criadoEm: "asc" }],
  });

  return movements.reduce((sum, movement) => sum + movementDelta(movement.tipo, moneyAmount(movement.valor)), 0);
}

export function assertNonNegativeBalance(balance: number) {
  if (balance < 0) {
    throw new Error("Saldo da reserva não pode ficar negativo");
  }
}

export async function assertMovementAllowed(
  userId: string,
  escopo: TipoPatrimonio,
  tipo: TipoMovimentoPatrimonio,
  valor: number,
  excludeMovementId?: string
) {
  if (tipo !== "RETIRADA") {
    return;
  }

  const balance = await getPatrimonyBalance(userId, escopo, excludeMovementId);
  assertNonNegativeBalance(balance - valor);
}

export async function createPatrimonyMovement(userId: string, input: PatrimonyMovementInput) {
  await assertMovementAllowed(userId, input.escopo, input.tipo, input.valor);

  return prisma.movimentoPatrimonial.create({
    data: {
      usuarioId: userId,
      escopo: input.escopo,
      tipo: input.tipo,
      valor: toMoneyDecimal(input.valor),
      data: startOfDay(input.data),
      descricao: input.descricao,
    },
  });
}

export async function updatePatrimonyMovement(
  userId: string,
  movementId: string,
  input: PatrimonyMovementInput
) {
  await assertMovementAllowed(userId, input.escopo, input.tipo, input.valor, movementId);

  return prisma.movimentoPatrimonial.update({
    where: { id: movementId, usuarioId: userId },
    data: {
      escopo: input.escopo,
      tipo: input.tipo,
      valor: toMoneyDecimal(input.valor),
      data: startOfDay(input.data),
      descricao: input.descricao,
    },
  });
}

export async function deletePatrimonyMovement(userId: string, movementId: string) {
  const movement = await prisma.movimentoPatrimonial.findFirst({
    where: { id: movementId, usuarioId: userId },
  });

  if (!movement) {
    throw new Error("Movimento não encontrado");
  }

  if (movement.tipo === "APORTE" || movement.tipo === "AJUSTE_INICIAL") {
    const balance = await getPatrimonyBalance(userId, movement.escopo, movementId);
    assertNonNegativeBalance(balance);
  }

  return prisma.movimentoPatrimonial.delete({
    where: { id: movementId, usuarioId: userId },
  });
}

export async function getReserveEvolution(userId: string, months = 12) {
  const now = new Date();
  const periodStart = startOfDay(new Date(now.getFullYear(), now.getMonth() - months, 1));
  const today = startOfDay(now);
  const lastMonthEnd = endOfMonth(now);

  const movements = await prisma.movimentoPatrimonial.findMany({
    where: {
      usuarioId: userId,
      escopo: "RESERVA_EMERGENCIA",
      data: { lte: lastMonthEnd },
    },
    orderBy: [{ data: "asc" }, { criadoEm: "asc" }],
  });

  let running = 0;
  const points: ReserveEvolutionPoint[] = [];
  const movementsInPeriod: typeof movements = [];

  for (const movement of movements) {
    const movementDate = startOfDay(movement.data);
    if (movementDate < periodStart) {
      running += movementDelta(movement.tipo, moneyAmount(movement.valor));
      continue;
    }

    movementsInPeriod.push(movement);
  }

  points.push({
    data: periodStart.toISOString(),
    mes: monthFormatter.format(periodStart),
    saldo: running,
    label: "Início do período",
  });

  for (const movement of movementsInPeriod) {
    const delta = movementDelta(movement.tipo, moneyAmount(movement.valor));
    running += delta;
    const movementDate = startOfDay(movement.data);

    points.push({
      data: movementDate.toISOString(),
      mes: dayFormatter.format(movementDate),
      saldo: running,
      label: movement.descricao,
      variacao: delta,
    });
  }

  const saldoAtual = await getPatrimonyBalance(userId, "RESERVA_EMERGENCIA");
  const lastPoint = points.at(-1);
  const lastPointDate = lastPoint ? startOfDay(new Date(lastPoint.data)) : null;

  if (!lastPointDate || lastPointDate.getTime() !== today.getTime() || lastPoint.saldo !== saldoAtual) {
    points.push({
      data: today.toISOString(),
      mes: dayFormatter.format(today),
      saldo: saldoAtual,
      label: "Hoje",
    });
  }

  return {
    saldoAtual,
    pontos: points,
  };
}
