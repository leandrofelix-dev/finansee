import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { categoryLinks } from "../../hateoas/resources.js";
import { collectionResponse, resourceResponse } from "../../hateoas/types.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { createCategoriaSchema, updateCategoriaSchema } from "../../schemas/categoria.schema.js";
import { asyncHandler, optionalFloat, paramId, serialize } from "../../utils/helpers.js";
import { getQueryString, textContains } from "../../utils/collection-filters.js";
import { parseBody } from "../../utils/validate.js";

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

categoriesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const q = getQueryString(req, "q");
    const categories = await prisma.categoria.findMany({
      where: {
        usuarioId: req.user!.id,
        ...(q ? { nome: textContains(q) } : {}),
      },
      orderBy: { nome: "asc" },
      include: {
        _count: {
          select: {
            movimentacoes: true,
            despesasFixas: true,
            comprasParceladas: true,
            dividas: true,
          },
        },
      },
    });
    const payload = categories.map(({ _count, ...category }) => ({
      ...category,
      usoCount:
        _count.movimentacoes +
        _count.despesasFixas +
        _count.comprasParceladas +
        _count.dividas,
    }));
    res.json(
      collectionResponse(serialize(payload), categoryLinks(), {
        count: payload.length,
      })
    );
  })
);

categoriesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { nome, cor, icone, limiteMaximo } = parseBody(createCategoriaSchema, req.body);
    const category = await prisma.categoria.create({
      data: {
        usuarioId: req.user!.id,
        nome,
        cor,
        icone,
        limiteMaximo: optionalFloat(limiteMaximo),
      },
    });
    res.status(201).json(resourceResponse(serialize(category), categoryLinks(category.id)));
  })
);

categoriesRouter.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { nome, cor, icone, limiteMaximo } = parseBody(updateCategoriaSchema, req.body);
    const category = await prisma.categoria.update({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
      data: {
        nome,
        cor,
        icone,
        limiteMaximo: optionalFloat(limiteMaximo),
      },
    });
    res.json(resourceResponse(serialize(category), categoryLinks(category.id)));
  })
);

categoriesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    await prisma.categoria.delete({
      where: { id: paramId(req.params.id), usuarioId: req.user!.id },
    });
    res.json(resourceResponse({ success: true }, categoryLinks()));
  })
);
