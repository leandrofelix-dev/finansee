import { Router } from "express";
import { buildIncomeData, recurrenceLabel } from "../../../domain/income/index.js";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { incomeLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { AppError } from "../../middleware/error-handler.js";
import { createEntradaSchema, updateEntradaSchema } from "../../schemas/entrada.schema.js";
import { asyncHandler, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const incomesRouter = Router();

incomesRouter.use(requireAuth);

const RECURRENCE_TYPE_QUERY: Record<string, "NENHUMA" | "SEMANAL" | "QUINZENAL" | "MENSAL" | "ANUAL"> = {
  NENHUMA: "NENHUMA",
  NONE: "NENHUMA",
  SEMANAL: "SEMANAL",
  WEEKLY: "SEMANAL",
  QUINZENAL: "QUINZENAL",
  BIWEEKLY: "QUINZENAL",
  MENSAL: "MENSAL",
  MONTHLY: "MENSAL",
  ANUAL: "ANUAL",
  YEARLY: "ANUAL",
};

function parseIncomeRecurrenceFilter(type: string | undefined) {
  if (!type) {
    return null;
  }

  const normalized = RECURRENCE_TYPE_QUERY[type.toUpperCase()];
  if (!normalized) {
    return { invalid: true as const };
  }

  if (normalized === "NENHUMA") {
    return { recorrente: false as const };
  }

  return { recorrente: true as const, tipoRecorrencia: normalized };
}

function presentIncome(income: Awaited<ReturnType<typeof prisma.entrada.findFirstOrThrow>>) {
  return {
    ...serialize(income),
    recurrenceLabel: recurrenceLabel(income),
  };
}

incomesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const type = getQueryString(req, "type");
    const recurrenceFilter = parseIncomeRecurrenceFilter(type);

    if (recurrenceFilter && "invalid" in recurrenceFilter) {
      throw new AppError(400, "Invalid recurrence type filter");
    }

    const incomes = await prisma.entrada.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(q
          ? {
              OR: [{ descricao: textContains(q) }, { observacoes: textContains(q) }],
            }
          : {}),
        ...(recurrenceFilter ?? {}),
      },
      orderBy: { data: "desc" },
    });
    res.json(
      collectionResponse(
        incomes.map(presentIncome),
        incomeLinks(),
        { count: incomes.length }
      )
    );
  })
);

incomesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = parseBody(createEntradaSchema, req.body);
    let data;
    try {
      data = buildIncomeData(body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid income data");
    }
    const income = await prisma.entrada.create({
      data: { ...data, usuarioId: req.user!.id },
    });
    res.status(201).json(resourceResponse(presentIncome(income), incomeLinks(income.id)));
  })
);

incomesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const body = parseBody(updateEntradaSchema, req.body);
    let data;
    try {
      data = buildIncomeData(body);
    } catch (error) {
      throw new AppError(400, error instanceof Error ? error.message : "Invalid income data");
    }
    const income = await prisma.entrada.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data,
    });
    res.json(resourceResponse(presentIncome(income), incomeLinks(income.id)));
  })
);

incomesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.entrada.delete({ where: { id: paramId(req.params.id), usuarioId: req.user!.id } });
    res.json(resourceResponse({ success: true }, incomeLinks()));
  })
);
