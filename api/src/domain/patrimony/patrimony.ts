import { prisma } from "../../infrastructure/prisma/client.js";
import { moneyAmount } from "../money.js";
import { getPatrimonyBalance } from "./patrimony-movements.js";

export type PatrimonyTotals = {
  reservaEmergencia: number;
  outrosInvestimentos: number;
  totalPatrimonio: number;
};

export type InvestmentPositionSummary = {
  id: string;
  descricao: string;
  valor: number;
};

export async function getPatrimonyTotals(userId: string, asOf?: Date): Promise<PatrimonyTotals> {
  const [reservaEmergencia, groupedInvestments] = await Promise.all([
    getPatrimonyBalance(userId, "RESERVA_EMERGENCIA", undefined, asOf),
    prisma.posicaoPatrimonial.groupBy({
      by: ["tipo"],
      where: { usuarioId: userId, tipo: "OUTRO_INVESTIMENTO" },
      _sum: { valor: true },
    }),
  ]);

  const outrosInvestimentos = groupedInvestments.reduce(
    (sum, row) => sum + moneyAmount(row._sum.valor),
    0
  );

  return {
    reservaEmergencia,
    outrosInvestimentos,
    totalPatrimonio: reservaEmergencia + outrosInvestimentos,
  };
}

export async function listInvestmentPositions(userId: string): Promise<InvestmentPositionSummary[]> {
  const rows = await prisma.posicaoPatrimonial.findMany({
    where: { usuarioId: userId, tipo: "OUTRO_INVESTIMENTO" },
    select: { id: true, descricao: true, valor: true },
    orderBy: [{ valor: "desc" }, { descricao: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    descricao: row.descricao,
    valor: moneyAmount(row.valor),
  }));
}
