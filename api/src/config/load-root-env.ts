import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

/** Carrega `.env` na raiz do monorepo (dev). Em prod o PM2 injeta FINANSEE_*. */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
dotenv.config({ path: path.join(root, ".env") });
