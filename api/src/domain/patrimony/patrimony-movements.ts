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
};

const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });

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
  const firstMonth = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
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
  let movementIndex = 0;
  const points: ReserveEvolutionPoint[] = [];

  for (let offset = 0; offset < months; offset += 1) {
    const monthStart = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + offset, 1);
    const monthEnd = endOfMonth(monthStart);

    while (movementIndex < movements.length && movements[movementIndex].data <= monthEnd) {
      const movement = movements[movementIndex];
      running += movementDelta(movement.tipo, moneyAmount(movement.valor));
      movementIndex += 1;
    }

    points.push({
      data: monthStart.toISOString(),
      mes: monthFormatter.format(monthStart),
      saldo: running,
    });
  }

  const saldoAtual = await getPatrimonyBalance(userId, "RESERVA_EMERGENCIA");

  return {
    saldoAtual,
    pontos: points,
  };
}

export async function getLegacyReserveMigrationStatus(userId: string) {
  const positions = await prisma.posicaoPatrimonial.findMany({
    where: {
      usuarioId: userId,
      tipo: "RESERVA_EMERGENCIA",
      valor: { gt: 0 },
    },
    orderBy: { descricao: "asc" },
  });

  if (!positions.length) {
    return { pending: [] as Array<{ id: string; descricao: string; valor: number }> };
  }

  const migratedIds = new Set(
    (
      await prisma.movimentoPatrimonial.findMany({
        where: {
          usuarioId: userId,
          escopo: "RESERVA_EMERGENCIA",
          tipo: "AJUSTE_INICIAL",
          posicaoPatrimonialId: { not: null },
        },
        select: { posicaoPatrimonialId: true },
      })
    )
      .map((movement) => movement.posicaoPatrimonialId)
      .filter((id): id is string => Boolean(id))
  );

  return {
    pending: positions
      .filter((position) => !migratedIds.has(position.id))
      .map((position) => ({
        id: position.id,
        descricao: position.descricao,
        valor: position.valor,
      })),
  };
}

export async function migrateLegacyReservePositions(
  userId: string,
  items: Array<{ posicaoId: string; data: Date }>
) {
  const migrated = [];

  for (const item of items) {
    const position = await prisma.posicaoPatrimonial.findFirst({
      where: {
        id: item.posicaoId,
        usuarioId: userId,
        tipo: "RESERVA_EMERGENCIA",
        valor: { gt: 0 },
      },
    });

    if (!position) {
      continue;
    }

    const existing = await prisma.movimentoPatrimonial.findFirst({
      where: {
        usuarioId: userId,
        posicaoPatrimonialId: position.id,
        tipo: "AJUSTE_INICIAL",
      },
    });

    if (existing) {
      continue;
    }

    const movement = await prisma.movimentoPatrimonial.create({
      data: {
        usuarioId: userId,
        escopo: "RESERVA_EMERGENCIA",
        tipo: "AJUSTE_INICIAL",
        valor: toMoneyDecimal(position.valor),
        data: startOfDay(item.data),
        descricao: position.descricao,
        posicaoPatrimonialId: position.id,
      },
    });

    await prisma.posicaoPatrimonial.update({
      where: { id: position.id },
      data: { valor: 0 },
    });

    migrated.push(movement);
  }

  return migrated;
}
