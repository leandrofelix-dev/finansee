import { prisma } from "../../infrastructure/prisma/client.js";

export type PatrimonyTotals = {
  reservaEmergencia: number;
  outrosInvestimentos: number;
  totalPatrimonio: number;
};

export async function getPatrimonyTotals(userId: string): Promise<PatrimonyTotals> {
  const grouped = await prisma.posicaoPatrimonial.groupBy({
    by: ["tipo"],
    where: { usuarioId: userId },
    _sum: { valor: true },
  });

  let reservaEmergencia = 0;
  let outrosInvestimentos = 0;

  for (const row of grouped) {
    const amount = row._sum.valor ?? 0;
    if (row.tipo === "RESERVA_EMERGENCIA") {
      reservaEmergencia = amount;
    } else {
      outrosInvestimentos = amount;
    }
  }

  return {
    reservaEmergencia,
    outrosInvestimentos,
    totalPatrimonio: reservaEmergencia + outrosInvestimentos,
  };
}
