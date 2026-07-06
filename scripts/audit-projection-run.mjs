import { prisma } from "../api/dist/infrastructure/prisma/client.js";
import { getFinancialSnapshot } from "../api/dist/domain/finance/finance.js";
import { presentDashboard } from "../api/dist/http/presenters/dashboard.js";

const email = process.argv[2] ?? "eu@leandrofelix.dev.br";

async function main() {
  const user = await prisma.usuario.findUnique({ where: { email } });
  if (!user) throw new Error(`User not found: ${email}`);

  const ref = new Date();
  const snap = await getFinancialSnapshot(user.id, ref);
  const dash = presentDashboard(snap, []);

  const inflowRemaining = Math.max(
    0,
    snap.transactions
      .filter((t) => t.tipo === "ENTRADA")
      .reduce((s, t) => s + Number(t.valor), 0) -
      snap.transactions
        .filter((t) => t.tipo === "ENTRADA" && t.data <= ref)
        .reduce((s, t) => s + Number(t.valor), 0)
  );

  const incomeOnlyToDate = snap.incomeToDate - snap.transactions
    .filter((t) => t.tipo === "ENTRADA" && t.data <= new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()))
    .reduce((s, t) => s + Number(t.valor), 0);

  console.log(
    JSON.stringify(
      {
        periodo: dash.periodo,
        totais: dash.totais,
        memoria_calculo: {
          saldoAtual:
            "rendaAteHoje - saidas_movimentacao_ate_hoje - fixosPagos (parcelas cash pagas via toggle entram em saidasAteHoje, não sempre em saldoAtual)",
          formula:
            "saldoFimMes = saldoAtual + rendasRestantes - fixosRestantes - parcelamentoRestante - dividasProjetadas - faturasProjetadas",
          snap: {
            balanceNow: snap.balanceNow,
            spendableIncome: snap.spendableIncome,
            incomeToDate: snap.incomeToDate,
            fixedProjected: snap.fixedProjected,
            fixedPaid: snap.fixedPaid,
            fixedRemaining: snap.fixedRemaining,
            installmentProjected: snap.installmentProjected,
            remainingInstallment: snap.remainingInstallment,
            invoiceProjected: snap.invoiceProjected,
            debtProjected: snap.debtProjected,
            outflowToDate: snap.outflowToDate,
            outflowsToDate: snap.outflowsToDate,
            projectedMonthEnd: snap.projectedMonthEnd,
          },
          verificacao:
            snap.balanceNow +
            dash.totais.rendasRestantes -
            snap.fixedRemaining -
            snap.remainingInstallment -
            snap.debtProjected -
            snap.invoiceProjected,
        },
      },
      null,
      2
    )
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
