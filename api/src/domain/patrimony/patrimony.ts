import { prisma } from "../../infrastructure/prisma/client.js";
import { moneyAmount } from "../money.js";
import { getPatrimonyBalance } from "./patrimony-movements.js";

export type PatrimonyTotals = {
  reservaEmergencia: number;
  outrosInvestimentos: number;
  totalPatrimonio: number;
};

export async function getPatrimonyTotals(userId: string): Promise<PatrimonyTotals> {
  const [reservaEmergencia, groupedInvestments] = await Promise.all([
    getPatrimonyBalance(userId, "RESERVA_EMERGENCIA"),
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
