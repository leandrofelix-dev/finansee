import { Router } from "express";
import { defaultMeta, rootLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { asyncHandler, serialize } from "../../utils/helpers.js";
import { requireAuth } from "../../middleware/require-auth.js";
import { getSessionUser } from "../../../infrastructure/auth/session.js";
import { openapiSpec } from "./openapi.js";

export const meRouter = Router();

meRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({
        type: "about:blank",
        title: "Unauthorized",
        status: 401,
        detail: "Authentication required",
      });
    }

    res.json(
      resourceResponse(
        serialize({ id: user.id, name: user.name, email: user.email, image: user.image }),
        rootLinks(),
        undefined,
        defaultMeta
      )
    );
  })
);

meRouter.get("/openapi.json", (_req, res) => {
  res.json(openapiSpec);
});
