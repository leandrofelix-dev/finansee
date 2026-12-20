import { prisma } from "../../infrastructure/prisma/client.js";
import { syncParcelasForInstallment } from "../installment/sync-parcelas.js";
import { syncCompraParceladaTransaction } from "../installment/sync-transactions.js";
import { recalculateInvoicesExpected } from "../invoice/recalculate.js";

function noon(year: number, monthIndex: number, day: number) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, lastDay), 12, 0, 0, 0);
}

function monthDay(day: number, monthOffset = 0) {
  const now = new Date();
  return noon(now.getFullYear(), now.getMonth() + monthOffset, day);
}

export async function seedDemoAccount(usuarioId: string) {
  const [bills, food, leisure, reserve, shopping, others] = await Promise.all([
    prisma.categoria.create({
      data: { nome: "Contas", cor: "#3d5563", icone: "Home", limiteMaximo: 2200, usuarioId },
    }),
    prisma.categoria.create({
      data: { nome: "Alimentação", cor: "#2d4a45", icone: "Utensils", limiteMaximo: 1200, usuarioId },
    }),
    prisma.categoria.create({
      data: { nome: "Lazer", cor: "#4a5568", icone: "Smile", limiteMaximo: 600, usuarioId },
    }),
    prisma.categoria.create({
      data: { nome: "Reserva", cor: "#5c6b5a", icone: "TrendingUp", usuarioId },
    }),
    prisma.categoria.create({
      data: { nome: "Compras", cor: "#52596b", icone: "ShoppingBag", usuarioId },
    }),
    prisma.categoria.create({
      data: { nome: "Outros", cor: "#4d5d6b", icone: "CircleDollarSign", usuarioId },
    }),
  ]);

  const card = await prisma.cartao.create({
    data: {
      nome: "Nubank",
      limite: 5000,
      diaFechamento: 5,
      diaVencimento: 12,
      cor: "#3d5563",
      usuarioId,
    },
  });

  await prisma.entrada.createMany({
    data: [
      {
        descricao: "Salário",
        valor: 6200,
        recorrente: true,
        data: monthDay(5),
        usuarioId,
      },
      {
        descricao: "Freelance",
        valor: 900,
        recorrente: false,
        data: monthDay(12),
        usuarioId,
      },
    ],
  });

  await prisma.despesaFixa.createMany({
    data: [
      {
        descricao: "Reserva de emergência",
        valor: 500,
        margemVariacao: 0,
        diaVencimento: 5,
        categoriaId: reserve.id,
        dataInicio: monthDay(5, -2),
        reservaEmergencia: true,
        usuarioId,
      },
      {
        descricao: "Aluguel",
        valor: 1800,
        margemVariacao: 0,
        diaVencimento: 10,
        categoriaId: bills.id,
        dataInicio: monthDay(5, -2),
        usuarioId,
      },
      {
        descricao: "Internet",
        valor: 120,
        margemVariacao: 0,
        diaVencimento: 8,
        categoriaId: bills.id,
        dataInicio: monthDay(5, -2),
        usuarioId,
      },
    ],
  });

  await prisma.divida.create({
    data: {
      descricao: "IPTU",
      valor: 210,
      recorrente: true,
      data: monthDay(1, -1),
      diaVencimento: 15,
      categoriaId: bills.id,
      usuarioId,
    },
  });

  const laptop = await prisma.compraParcelada.create({
    data: {
      descricao: "Notebook",
      valorTotal: 4800,
      quantidadeParcelas: 8,
      parcelaInicial: 3,
      valorParcela: 600,
      dataInicio: monthDay(10, -2),
      formaPagamento: "CARTAO",
      cartaoId: card.id,
      categoriaId: shopping.id,
      usuarioId,
    },
  });
  const gym = await prisma.compraParcelada.create({
    data: {
      descricao: "Academia",
      valorTotal: 960,
      quantidadeParcelas: 12,
      parcelaInicial: 4,
      valorParcela: 80,
      dataInicio: monthDay(15, -3),
      formaPagamento: "DINHEIRO",
      descricaoFormaPagamento: "Débito em conta",
      categoriaId: others.id,
      usuarioId,
    },
  });

  for (const installment of [laptop, gym]) {
    await syncCompraParceladaTransaction(installment.formaPagamento, {
      usuarioId,
      compraParceladaId: installment.id,
      descricao: installment.descricao,
      parcelaInicial: installment.parcelaInicial,
      quantidadeParcelas: installment.quantidadeParcelas,
      valorParcela: installment.valorParcela,
      dataInicio: installment.dataInicio,
      categoriaId: installment.categoriaId!,
    });
    await syncParcelasForInstallment(installment);
  }

  await prisma.movimentacao.createMany({
    data: [
      {
        descricao: "Supermercado",
        valor: 286.4,
        tipo: "SAIDA",
        data: monthDay(6),
        categoriaId: food.id,
        usuarioId,
      },
      {
        descricao: "Farmácia",
        valor: 74.9,
        tipo: "SAIDA",
        data: monthDay(9),
        categoriaId: others.id,
        usuarioId,
      },
      {
        descricao: "Jantar",
        valor: 128,
        tipo: "SAIDA",
        data: monthDay(11),
        categoriaId: leisure.id,
        cartaoId: card.id,
        usuarioId,
      },
    ],
  });

  const reservePosition = await prisma.posicaoPatrimonial.create({
    data: {
      descricao: "Reserva",
      valor: 8500,
      tipo: "RESERVA_EMERGENCIA",
      usuarioId,
    },
  });
  await prisma.posicaoPatrimonial.create({
    data: {
      descricao: "Tesouro Selic",
      valor: 4200,
      tipo: "OUTRO_INVESTIMENTO",
      usuarioId,
    },
  });
  await prisma.movimentoPatrimonial.create({
    data: {
      escopo: "RESERVA_EMERGENCIA",
      tipo: "APORTE",
      valor: 500,
      data: monthDay(5),
      descricao: "Aporte do mês",
      usuarioId,
      posicaoPatrimonialId: reservePosition.id,
    },
  });

  await recalculateInvoicesExpected({ usuarioId });
}
