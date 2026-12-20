import { Router } from "express";
import { prisma } from "../../../infrastructure/prisma/client.js";
import { seedDemoAccount } from "../../../domain/demo/seed.js";
import {
  DEMO_HEADER,
  allowDemoCreation,
  deleteDemoUser,
  demoEmail,
  dropDemoToken,
  getDemoUser,
  issueDemoToken,
} from "../../../domain/demo/session.js";
import { problem } from "../../middleware/error-handler.js";
import { asyncHandler } from "../../utils/helpers.js";

export const demoRouter = Router();

demoRouter.post(
  "/demo",
  asyncHandler(async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    if (!allowDemoCreation(ip)) {
      return problem(res, 429, "Too Many Requests", "Muitas demonstrações abertas deste endereço. Tente mais tarde.");
    }

    const user = await prisma.usuario.create({
      data: {
        name: "Visitante",
        email: demoEmail(),
        financialPeriodStartDay: 5,
        birthDate: new Date("1992-04-18T00:00:00.000Z"),
        plannedMonthlyContribution: 600,
        plannedReserveContribution: 400,
        desiredMonthlyIncome: 4500,
      },
    });

    try {
      await seedDemoAccount(user.id);
    } catch (error) {
      await deleteDemoUser(user.id);
      throw error;
    }

    res.status(201).json({ token: issueDemoToken(user.id) });
  })
);

demoRouter.delete(
  "/demo",
  asyncHandler(async (req, res) => {
    const token = req.header(DEMO_HEADER);
    const userId = token ? dropDemoToken(token) : null;
    if (userId) await deleteDemoUser(userId);
    res.status(204).end();
  })
);

demoRouter.patch(
  "/demo/profile",
  asyncHandler(async (req, res) => {
    const user = await getDemoUser(req.header(DEMO_HEADER));
    if (!user) {
      return problem(res, 401, "Unauthorized", "Demonstração expirada");
    }

    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name) {
      return problem(res, 400, "Bad Request", "O nome não pode ficar vazio.");
    }
    const image = req.body?.image;
    if (image !== undefined && image !== null && typeof image !== "string") {
      return problem(res, 400, "Bad Request", "Imagem inválida.");
    }

    const updated = await prisma.usuario.update({
      where: { id: user.id },
      data: {
        name,
        ...(image !== undefined ? { image: image || null } : {}),
      },
      select: { id: true, name: true, email: true, image: true },
    });
    res.json({ data: updated });
  })
);
