import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { getEnv, getTrustedOrigins, isPrivateNetworkOrigin } from "./config/env.js";
import { auth } from "./infrastructure/auth/auth.js";
import { errorHandler } from "./http/middleware/error-handler.js";
import { notFoundHandler } from "./http/middleware/not-found.js";
import { apiRouter } from "./http/routes/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const env = getEnv();
  const app = express();

  if (env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const allowed = getTrustedOrigins();
        if (allowed.includes(origin) || isPrivateNetworkOrigin(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS: origin ${origin} not allowed`));
      },
      credentials: true,
    })
  );

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

  app.all("/api/v1/auth/*splat", toNodeHandler(auth));

  app.use(express.json({ limit: "1mb" }));

  app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export function getPort() {
  return getEnv().PORT;
}
