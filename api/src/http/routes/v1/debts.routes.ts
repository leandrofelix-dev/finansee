import { Router } from "express";
import { getUserFinancialPeriod } from "../../../domain/user/preferences.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { debtLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { createDividaSchema, updateDividaSchema } from "../../schemas/divida.schema.js";
import { asyncHandler, optionalId, paramId, serialize, toBool } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";
import { getQueryString, getQueryStringList, categoryIdFilter, textContains } from "../../utils/collection-filters.js";

export const debtsRouter = Router();

debtsRouter.use(requireAuth);

debtsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const categoryIds = getQueryStringList(req, "categoryId");
    const status = getQueryString(req, "status");
    const type = getQueryString(req, "type");

    const debts = await prisma.divida.findMany({
      where: {
        usuarioId: req.user!.id,
        ...categoryIdFilter(categoryIds),
        ...(status === "true" ? { pago: true } : status === "false" ? { pago: false } : {}),
        ...(type === "true" ? { recorrente: true } : type === "false" ? { recorrente: false } : {}),
        ...(q
          ? {
              OR: [{ descricao: textContains(q) }, { categoria: { nome: textContains(q) } }],
            }
          : {}),
      },
      include: { categoria: true },
      orderBy: [{ pago: "asc" }, { data: "asc" }],
    });
    res.json(collectionResponse(serialize(debts), debtLinks(), { count: debts.length }));
  })
);

debtsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { descricao, valor, recorrente, data, diaVencimento, categoriaId, dataFim, pago } = parseBody(
      createDividaSchema,
      req.body
    );

    const recurring = toBool(recorrente);

    const debt = await prisma.divida.create({
      data: {
        usuarioId: req.user!.id,
        descricao,
        valor: Number.parseFloat(String(valor)),
        recorrente: recurring,
        data: new Date(data),
        diaVencimento:
          recurring && diaVencimento !== undefined && diaVencimento !== ""
            ? Number.parseInt(String(diaVencimento), 10)
            : null,
        categoriaId: optionalId(categoriaId),
        dataFim: dataFim ? new Date(dataFim) : null,
        pago: toBool(pago),
      },
      include: { categoria: true },
    });

    res.status(201).json(resourceResponse(serialize(debt), debtLinks(debt.id, debt.pago)));
  })
);

debtsRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { descricao, valor, recorrente, data, diaVencimento, categoriaId, dataFim, pago } = parseBody(
      updateDividaSchema,
      req.body
    );

    const recurring = toBool(recorrente);

    const debt = await prisma.divida.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data: {
        descricao,
        valor: Number.parseFloat(String(valor)),
        recorrente: recurring,
        data: new Date(data),
        diaVencimento:
          recurring && diaVencimento !== undefined && diaVencimento !== ""
            ? Number.parseInt(String(diaVencimento), 10)
            : null,
        categoriaId: optionalId(categoriaId),
        dataFim: dataFim ? new Date(dataFim) : null,
        pago: toBool(pago),
      },
      include: { categoria: true },
    });

    res.json(resourceResponse(serialize(debt), debtLinks(debt.id, debt.pago)));
  })
);

debtsRouter.put(
  "/:id/payments",
  asyncHandler(async (req, res) => {
    const { paymentKey } = await getUserFinancialPeriod(req.user!.id);
    const mes =
      req.body.mes !== undefined && req.body.mes !== ""
        ? Number.parseInt(String(req.body.mes), 10)
        : paymentKey.month;
    const ano =
      req.body.ano !== undefined && req.body.ano !== ""
        ? Number.parseInt(String(req.body.ano), 10)
        : paymentKey.year;
    const pago = toBool(req.body.pago ?? req.body.isPaid);

    if (mes < 1 || mes > 12 || ano < 2000) {
      throw new AppError(400, "Invalid payment period");
    }

    const debt = await prisma.divida.findFirst({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
    });
    if (!debt) {
      throw new AppError(404, "Not Found");
    }
    if (!debt.recorrente) {
      throw new AppError(400, "Only recurring debts support period payments");
    }

    const payment = await prisma.pagamentoDivida.upsert({
      where: {
        dividaId_mes_ano: {
          dividaId: paramId(req.params.id),
          mes,
          ano,
        },
      },
      create: {
        dividaId: paramId(req.params.id),
        mes,
        ano,
        pago,
        pagoEm: pago ? new Date() : null,
      },
      update: {
        pago,
        pagoEm: pago ? new Date() : null,
      },
    });

    res.json(resourceResponse(serialize(payment), debtLinks(debt.id, debt.pago)));
  })
);

debtsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.divida.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    res.json(resourceResponse({ success: true }, debtLinks()));
  })
);
