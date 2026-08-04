import "../../src/config/load-root-env.js";
import { prisma } from "../../src/infrastructure/prisma/client.js";
import { buildParcelaRows } from "../../src/domain/installment/parcela-rows.js";
import { syncParcelasForInstallment } from "../../src/domain/installment/sync-parcelas.js";

async function main() {
  const installments = await prisma.compraParcelada.findMany({
    include: {
      cartao: true,
      pagamentos: true,
      parcelas: true,
    },
  });

  let created = 0;
  let updated = 0;

  for (const installment of installments) {
    const beforeCount = installment.parcelas.length;
    const expectedRows = buildParcelaRows(installment);

    await syncParcelasForInstallment({
      ...installment,
      parcelas: installment.parcelas.map((parcela) => ({
        numero: parcela.numero,
        pago: parcela.pago,
        pagoEm: parcela.pagoEm,
      })),
    });

    if (beforeCount === 0) {
      created += expectedRows.length;
    } else {
      updated += expectedRows.length;
    }
  }

  console.log(
    JSON.stringify(
      {
        installments: installments.length,
        parcelasCreated: created,
        parcelasUpdated: updated,
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
