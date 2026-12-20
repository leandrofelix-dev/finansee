import { Router } from "express";
import { defaultMeta, rootLinks } from "../../hateoas/resources.js";
import { link, resourceResponse } from "../../hateoas/types.js";
import { adminUsersRouter } from "./admin-users.routes.js";
import { aggregatesRouter } from "./aggregates.routes.js";
import { cardsRouter } from "./cards.routes.js";
import { categoriesRouter } from "./categories.routes.js";
import { demoRouter } from "./demo.routes.js";
import { debtsRouter } from "./debts.routes.js";
import { patrimonyRouter } from "./patrimony.routes.js";
import { fixedExpensesRouter } from "./fixed-expenses.routes.js";
import { incomesRouter } from "./incomes.routes.js";
import { installmentsRouter } from "./installments.routes.js";
import { invoicesRouter } from "./invoices.routes.js";
import { meRouter } from "./me.routes.js";
import { notificationsRouter } from "./notifications.routes.js";
import { pushRouter } from "./push.routes.js";
import { retirementRouter } from "./retirement.routes.js";
import { transactionsRouter } from "./transactions.routes.js";
import { uploadRouter } from "./upload.routes.js";

export const v1Router = Router();

v1Router.get("/", (_req, res) => {
  res.json(
    resourceResponse(
      {
        name: "Finances API",
        version: "1.0.0",
        description: "API REST com HATEOAS para finanças pessoais",
      },
      rootLinks(),
      undefined,
      defaultMeta
    )
  );
});

v1Router.get("/health", (_req, res) => {
  res.json(
    resourceResponse(
      { status: "ok" },
      {
        self: link("/api/v1/health"),
        api: link("/api/v1"),
      }
    )
  );
});

v1Router.use(demoRouter);
v1Router.use(meRouter);
v1Router.use("/categories", categoriesRouter);
v1Router.use("/cards", cardsRouter);
v1Router.use("/incomes", incomesRouter);
v1Router.use("/transactions", transactionsRouter);
v1Router.use("/fixed-expenses", fixedExpensesRouter);
v1Router.use("/installments", installmentsRouter);
v1Router.use("/invoices", invoicesRouter);
v1Router.use("/debts", debtsRouter);
v1Router.use("/patrimony", patrimonyRouter);
v1Router.use("/retirement", retirementRouter);
v1Router.use("/notifications", notificationsRouter);
v1Router.use("/push", pushRouter);
v1Router.use("/admin/users", adminUsersRouter);
v1Router.use(aggregatesRouter);
v1Router.use("/upload", uploadRouter);
