import { Router } from "express";
import { z } from "zod";
import {
  deletePushSubscription,
  getVapidPublicKey,
  isPushConfigured,
  savePushSubscription,
} from "../../../domain/push/index.js";
import { apiPath } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { AppError } from "../../middleware/error-handler.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { asyncHandler } from "../../utils/helpers.js";
import { parseBody } from "../../utils/validate.js";

export const pushRouter = Router();

pushRouter.use(requireAuth);

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
  userAgent: z.string().max(512).optional().nullable(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url(),
});

pushRouter.get(
  "/vapid-public-key",
  asyncHandler(async (_req, res) => {
    if (!isPushConfigured()) {
      throw new AppError(503, "Web Push não configurado neste ambiente");
    }
    res.json(
      resourceResponse(
        { publicKey: getVapidPublicKey() },
        { self: link(apiPath("/push/vapid-public-key")) }
      )
    );
  })
);

pushRouter.post(
  "/subscriptions",
  asyncHandler(async (req, res) => {
    if (!isPushConfigured()) {
      throw new AppError(503, "Web Push não configurado neste ambiente");
    }
    const body = parseBody(subscriptionSchema, req.body);
    const saved = await savePushSubscription(req.user!.id, {
      endpoint: body.endpoint,
      keys: body.keys,
      userAgent: body.userAgent ?? req.get("user-agent") ?? null,
    });
    res.status(201).json(
      resourceResponse(
        { id: saved.id, endpoint: saved.endpoint },
        {
          self: link(apiPath("/push/subscriptions")),
          delete: link(apiPath("/push/subscriptions"), "DELETE"),
        }
      )
    );
  })
);

pushRouter.delete(
  "/subscriptions",
  asyncHandler(async (req, res) => {
    const body = parseBody(unsubscribeSchema, req.body);
    const removed = await deletePushSubscription(req.user!.id, body.endpoint);
    if (!removed) {
      throw new AppError(404, "Inscrição push não encontrada");
    }
    res.json(
      resourceResponse({ success: true }, { self: link(apiPath("/push/subscriptions")) })
    );
  })
);
