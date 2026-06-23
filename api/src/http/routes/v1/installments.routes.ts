import { Router } from "express";
import {
  buildInstallmentData,
  resolveInstallmentParcels,
} from "../../../domain/installment/index.js";
import { moneyAmount } from "../../../domain/money.js";
import { syncParcelasForInstallment } from "../../../domain/installment/sync-parcelas.js";
import {
  syncCompraParceladaTransaction,
} from "../../../domain/installment/sync-transactions.js";
import { recalculateInvoicesForInstallmentChange } from "../../../domain/invoice/recalculate.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { installmentLinks, installmentResource } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import {
  createCompraParceladaSchema,
  updateCompraParceladaSchema,
} from "../../schemas/compraParcelada.schema.js";
import { asyncHandler, paramId, serialize, toBool } from "../../utils/helpers.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const installmentsRouter = Router();

installmentsRouter.use(requireAuth);

type InstallmentWithRelations = Awaited<
  ReturnType<
    typeof prisma.compraParcelada.findMany<{
      include: { cartao: true; categoria: true; pagamentos: true; parcelas: true };
    }>
  >
>[number];

type InvoiceSummary = {
  id: string;
  cartaoId: string;
  mes: number;
  ano: number;
  status: string;
};

function presentInstallment(installment: InstallmentWithRelations, invoices: InvoiceSummary[]) {
  const { pagamentos, parcelas, ...rest } = installment;
  const parcelasResponse = resolveInstallmentParcels(
    installment,
    pagamentos.map((payment) => ({
      numeroParcela: payment.numeroParcela,
      pago: payment.pago,
    })),
    invoices,
    parcelas.map((parcela) => ({
      numero: parcela.numero,
      pago: parcela.pago,
      dataCobranca: parcela.dataCobranca,
      faturaCartaoId: parcela.faturaCartaoId,
    }))
  );

  return {
    ...serialize(rest),
    parcelas: parcelasResponse.sort((left, right) => left.numero - right.numero),
  };
}

async function loadInvoicesForInstallments(userId: string, installments: InstallmentWithRelations[]) {
  const cardIds = [...new Set(installments.map((item) => item.cartaoId).filter(Boolean))] as string[];
  if (!cardIds.length) {
    return [] as InvoiceSummary[];
  }

  return prisma.faturaCartao.findMany({
    where: { usuarioId: userId, cartaoId: { in: cardIds } },
    select: { id: true, cartaoId: true, mes: true, ano: true, status: true },
  });
}

installmentsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const type = getQueryString(req, "type");
    const categoryIds = getQueryStringList(req, "categoryId");
    const cardId = getQueryString(req, "cardId");

    const installments = await prisma.compraParcelada.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(type ? { formaPagamento: type as "DINHEIRO" | "CARTAO" } : {}),
        ...categoryIdFilter(categoryIds),
        ...(cardId ? { cartaoId: cardId } : {}),
        ...(q
          ? {
              OR: [
                { descricao: textContains(q) },
                { categoria: { nome: textContains(q) } },
                { cartao: { nome: textContains(q) } },
                { descricaoFormaPagamento: textContains(q) },
              ],
            }
          : {}),
      },
      orderBy: { dataInicio: "desc" },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    const invoices = await loadInvoicesForInstallments(req.user!.id, installments);

    res.json(
      collectionResponse(
        installments.map((installment) => presentInstallment(installment, invoices)),
        installmentLinks(),
        { count: installments.length }
      )
    );
  })
);

async function assertInstallmentRelations(
  userId: string,
  data: { cartaoId: string | null; categoriaId: string }
) {
  const category = await prisma.categoria.findFirst({
    where: { id: data.categoriaId, usuarioId: userId },
  });
  if (!category) {
    throw new AppError(404, "Category not found");
  }

  if (data.cartaoId) {
    const card = await prisma.cartao.findFirst({
      where: { id: data.cartaoId, usuarioId: userId },
    });
    if (!card) {
      throw new AppError(404, "Card not found");
    }
  }
}

installmentsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = parseBody(createCompraParceladaSchema, req.body);
    let data;
    try {
      data = buildInstallmentData(body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid installment data");
    }

    await assertInstallmentRelations(req.user!.id, {
      cartaoId: data.cartaoId,
      categoriaId: data.categoriaId,
    });

    const installment = await prisma.compraParcelada.create({
      data: { ...data, usuarioId: req.user!.id },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    await syncCompraParceladaTransaction(installment.formaPagamento, {
      usuarioId: req.user!.id,
      compraParceladaId: installment.id,
      descricao: data.descricao,
      parcelaInicial: data.parcelaInicial,
      quantidadeParcelas: data.quantidadeParcelas,
      valorParcela: moneyAmount(data.valorParcela),
      dataInicio: data.dataInicio,
      categoriaId: data.categoriaId,
    });

    await syncParcelasForInstallment(installment);
    await recalculateInvoicesForInstallmentChange(req.user!.id, data.cartaoId ?? null);

    const refreshed = await prisma.compraParcelada.findFirstOrThrow({
      where: { id: installment.id, usuarioId: req.user!.id },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    const invoices = await loadInvoicesForInstallments(req.user!.id, [refreshed]);
    const { links, actions } = installmentResource(refreshed.id, refreshed.formaPagamento);

    res
      .status(201)
      .json(resourceResponse(presentInstallment(refreshed, invoices), links, actions));
  })
);

installmentsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = paramId(req.params.id);
    const existing = await prisma.compraParcelada.findFirst({
      where: { id, usuarioId: req.user!.id },
    });
    const body = parseBody(updateCompraParceladaSchema, req.body);
    let data;
    try {
      data = buildInstallmentData(body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid installment data");
    }

    await assertInstallmentRelations(req.user!.id, {
      cartaoId: data.cartaoId,
      categoriaId: data.categoriaId,
    });

    const installment = await prisma.compraParcelada.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data,
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    await syncCompraParceladaTransaction(installment.formaPagamento, {
      usuarioId: req.user!.id,
      compraParceladaId: installment.id,
      descricao: data.descricao,
      parcelaInicial: data.parcelaInicial,
      quantidadeParcelas: data.quantidadeParcelas,
      valorParcela: moneyAmount(data.valorParcela),
      dataInicio: data.dataInicio,
      categoriaId: data.categoriaId,
    });

    await syncParcelasForInstallment(installment);
    await recalculateInvoicesForInstallmentChange(
      req.user!.id,
      data.cartaoId ?? null,
      existing?.cartaoId ?? null
    );

    const refreshed = await prisma.compraParcelada.findFirstOrThrow({
      where: { id: installment.id, usuarioId: req.user!.id },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    const invoices = await loadInvoicesForInstallments(req.user!.id, [refreshed]);
    const { links, actions } = installmentResource(refreshed.id, refreshed.formaPagamento);

    res.json(resourceResponse(presentInstallment(refreshed, invoices), links, actions));
  })
);

installmentsRouter.put(
  "/:id/payments",
  asyncHandler(async (req, res) => {
    const numeroParcela = Number.parseInt(String(req.body.numeroParcela ?? req.body.installmentNumber ?? ""), 10);
    const pago = toBool(req.body.pago ?? req.body.isPaid);

    if (!Number.isInteger(numeroParcela) || numeroParcela < 1) {
      throw new AppError(400, "Invalid installment number");
    }

    const installment = await prisma.compraParcelada.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });
    if (!installment) {
      throw new AppError(404, "Not Found");
    }
    if (installment.formaPagamento !== "DINHEIRO") {
      throw new AppError(400, "Only cash installments support manual parcel payments");
    }
    if (numeroParcela > installment.quantidadeParcelas) {
      throw new AppError(400, "Installment number exceeds total installments");
    }

    await prisma.pagamentoParcela.upsert({
      where: {
        compraParceladaId_numeroParcela: {
          compraParceladaId: installment.id,
          numeroParcela,
        },
      },
      create: {
        compraParceladaId: installment.id,
        numeroParcela,
        pago,
        pagoEm: pago ? new Date() : null,
      },
      update: {
        pago,
        pagoEm: pago ? new Date() : null,
      },
    });

    const installmentWithPayment = await prisma.compraParcelada.findFirstOrThrow({
      where: { id: installment.id, usuarioId: req.user!.id },
      include: { cartao: true, categoria: true, pagamentos: true, parcelas: true },
    });

    await syncParcelasForInstallment(installmentWithPayment);

    const updated = installmentWithPayment;

    const invoices = await loadInvoicesForInstallments(req.user!.id, [updated]);
    const { links, actions } = installmentResource(updated.id, updated.formaPagamento);

    res.json(resourceResponse(presentInstallment(updated, invoices), links, actions));
  })
);

installmentsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const existing = await prisma.compraParcelada.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
    });
    await prisma.compraParcelada.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    await syncCompraParceladaTransaction("CARTAO", {
      usuarioId: req.user!.id,
      compraParceladaId: paramId(req.params.id),
      descricao: "",
      parcelaInicial: 1,
      quantidadeParcelas: 1,
      valorParcela: 0,
      dataInicio: new Date(),
      categoriaId: existing?.categoriaId ?? "",
    });
    await recalculateInvoicesForInstallmentChange(req.user!.id, existing?.cartaoId ?? null);
    res.json(resourceResponse({ success: true }, installmentLinks()));
  })
);
