import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Deletando dados antigos...");
  await prisma.movimentacao.deleteMany();
  await prisma.parcela.deleteMany();
  await prisma.pagamentoParcela.deleteMany();
  await prisma.divida.deleteMany();
  await prisma.pagamentoDespesaFixa.deleteMany();
  await prisma.despesaFixa.deleteMany();
  await prisma.compraParcelada.deleteMany();
  await prisma.faturaCartao.deleteMany();
  await prisma.entrada.deleteMany();
  await prisma.cartao.deleteMany();
  await prisma.categoria.deleteMany();
  await prisma.usuario.deleteMany();

  console.log("Criando usuário padrão...");
  const user = await prisma.usuario.create({
    data: {
      name: "Usuário Teste",
      email: "teste@example.com",
      financialPeriodStartDay: 5,
    },
  });

  console.log("Criando categorias...");
  const catBills = await prisma.categoria.create({
    data: { nome: "Contas Fixas", cor: "#eebefa", icone: "Home", percentualAlocacao: 40.0, usuarioId: user.id },
  });
  const catFood = await prisma.categoria.create({
    data: { nome: "Alimentação", cor: "#ffc9c9", icone: "Utensils", percentualAlocacao: 25.0, usuarioId: user.id },
  });
  const catLeisure = await prisma.categoria.create({
    data: { nome: "Lazer", cor: "#ffd8a8", icone: "Smile", percentualAlocacao: 15.0, usuarioId: user.id },
  });
  const catReserve = await prisma.categoria.create({
    data: { nome: "Investimentos/Reserva", cor: "#b2f2bb", icone: "TrendingUp", percentualAlocacao: 20.0, usuarioId: user.id },
  });
  const catShopping = await prisma.categoria.create({
    data: { nome: "Compras", cor: "#d0ebff", icone: "ShoppingBag", percentualAlocacao: 0.0, usuarioId: user.id },
  });
  const catOthers = await prisma.categoria.create({
    data: { nome: "Outros", cor: "#e9ecef", icone: "DollarSign", percentualAlocacao: 0.0, usuarioId: user.id },
  });

  console.log("Criando cartões...");
  const cardNubank = await prisma.cartao.create({
    data: {
      nome: "Nubank",
      limite: 5000.0,
      diaFechamento: 5,
      diaVencimento: 10,
      cor: "#8a05be",
      usuarioId: user.id,
    },
  });
  const cardXP = await prisma.cartao.create({
    data: {
      nome: "XP Visa Infinite",
      limite: 10000.0,
      diaFechamento: 15,
      diaVencimento: 25,
      cor: "#000000",
      usuarioId: user.id,
    },
  });

  console.log("Criando entradas...");
  await prisma.entrada.create({
    data: {
      descricao: "Salário Principal",
      valor: 5500.0,
      recorrente: true,
      data: new Date("2026-06-01T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });
  await prisma.entrada.create({
    data: {
      descricao: "Freelance Design",
      valor: 1200.0,
      recorrente: false,
      data: new Date("2026-06-05T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });
  await prisma.entrada.create({
    data: {
      descricao: "Rendimento FIIs",
      valor: 300.0,
      recorrente: true,
      data: new Date("2026-06-08T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });

  console.log("Criando despesas fixas...");
  await prisma.despesaFixa.create({
    data: {
      descricao: "Reserva de emergência",
      valor: 550.0,
      margemVariacao: 0.0,
      diaVencimento: 5,
      categoriaId: catReserve.id,
      dataInicio: new Date("2026-06-01T00:00:00.000Z"),
      reservaEmergencia: true,
      usuarioId: user.id,
    },
  });
  await prisma.despesaFixa.create({
    data: {
      descricao: "Aluguel & Condomínio",
      valor: 1600.0,
      margemVariacao: 0.0,
      diaVencimento: 10,
      categoriaId: catBills.id,
      dataInicio: new Date("2026-06-01T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });
  await prisma.despesaFixa.create({
    data: {
      descricao: "Energia Elétrica (Enel)",
      valor: 180.0,
      margemVariacao: 15.0,
      diaVencimento: 15,
      categoriaId: catBills.id,
      dataInicio: new Date("2026-06-01T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });
  await prisma.despesaFixa.create({
    data: {
      descricao: "Assinatura Netflix",
      valor: 55.9,
      margemVariacao: 0.0,
      diaVencimento: 20,
      categoriaId: catLeisure.id,
      dataInicio: new Date("2026-06-01T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });
  await prisma.despesaFixa.create({
    data: {
      descricao: "Internet Banda Larga",
      valor: 120.0,
      margemVariacao: 0.0,
      diaVencimento: 8,
      categoriaId: catBills.id,
      dataInicio: new Date("2026-06-01T00:00:00.000Z"),
      usuarioId: user.id,
    },
  });

  console.log("Criando dívidas...");
  await prisma.divida.create({
    data: {
      descricao: "IPTU",
      valor: 210.0,
      recorrente: true,
      data: new Date("2026-06-01T00:00:00.000Z"),
      diaVencimento: 12,
      categoriaId: catBills.id,
      usuarioId: user.id,
    },
  });
  await prisma.divida.create({
    data: {
      descricao: "Consulta médica parcelada fora do cartão",
      valor: 320.0,
      recorrente: false,
      data: new Date("2026-06-18T00:00:00.000Z"),
      categoriaId: catOthers.id,
      usuarioId: user.id,
    },
  });

  console.log("Criando compras parceladas...");
  const instLaptop = await prisma.compraParcelada.create({
    data: {
      descricao: "Notebook MacBook Air",
      valorTotal: 6000.0,
      quantidadeParcelas: 10,
      parcelaInicial: 3,
      valorParcela: 600.0,
      dataInicio: new Date("2026-04-10T00:00:00.000Z"),
      formaPagamento: "CARTAO",
      descricaoFormaPagamento: "Fatura do cartão Nubank",
      cartaoId: cardNubank.id,
      categoriaId: catShopping.id,
      usuarioId: user.id,
    },
  });

  const instGym = await prisma.compraParcelada.create({
    data: {
      descricao: "Plano Anual Academia",
      valorTotal: 1200.0,
      quantidadeParcelas: 12,
      parcelaInicial: 6,
      valorParcela: 100.0,
      dataInicio: new Date("2026-01-15T00:00:00.000Z"),
      formaPagamento: "DINHEIRO",
      descricaoFormaPagamento: "Débito automático na conta corrente",
      categoriaId: catOthers.id,
      usuarioId: user.id,
    },
  });

  console.log("Criando movimentações...");
  await prisma.movimentacao.create({
    data: {
      descricao: "Supermercado Extra",
      valor: 245.5,
      tipo: "SAIDA",
      data: new Date("2026-06-03T14:30:00.000Z"),
      categoriaId: catFood.id,
      usuarioId: user.id,
    },
  });
  await prisma.movimentacao.create({
    data: {
      descricao: "Jantar Pizzaria",
      valor: 110.0,
      tipo: "SAIDA",
      data: new Date("2026-06-06T20:00:00.000Z"),
      categoriaId: catFood.id,
      usuarioId: user.id,
    },
  });
  await prisma.movimentacao.create({
    data: {
      descricao: "Uber Cinema",
      valor: 35.0,
      tipo: "SAIDA",
      data: new Date("2026-06-07T18:15:00.000Z"),
      categoriaId: catLeisure.id,
      usuarioId: user.id,
    },
  });
  await prisma.movimentacao.create({
    data: {
      descricao: "Notebook MacBook Air (Parcela 3/10)",
      valor: 600.0,
      tipo: "SAIDA",
      data: new Date("2026-06-10T12:00:00.000Z"),
      categoriaId: catShopping.id,
      cartaoId: cardNubank.id,
      compraParceladaId: instLaptop.id,
      usuarioId: user.id,
    },
  });
  await prisma.movimentacao.create({
    data: {
      descricao: "Restaurante Japonês",
      valor: 150.0,
      tipo: "SAIDA",
      data: new Date("2026-06-02T21:30:00.000Z"),
      categoriaId: catFood.id,
      cartaoId: cardNubank.id,
      usuarioId: user.id,
    },
  });
  await prisma.movimentacao.create({
    data: {
      descricao: "Plano Anual Academia (Parcela 6/12)",
      valor: 100.0,
      tipo: "SAIDA",
      data: new Date("2026-06-15T09:00:00.000Z"),
      categoriaId: catOthers.id,
      compraParceladaId: instGym.id,
      usuarioId: user.id,
    },
  });

  console.log("Criando faturas...");
  await prisma.faturaCartao.create({
    data: {
      cartaoId: cardNubank.id,
      mes: 5,
      ano: 2026,
      valorReal: 750.0,
      status: "PAGA",
      usuarioId: user.id,
    },
  });
  await prisma.faturaCartao.create({
    data: {
      cartaoId: cardNubank.id,
      mes: 6,
      ano: 2026,
      valorEsperado: 600.0,
      valorReal: 750.0,
      valorRealManual: true,
      status: "FECHADA",
      usuarioId: user.id,
    },
  });

  console.log("Banco de dados populado com sucesso!");
}

main()
  .catch((e) => {
    console.error("Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
