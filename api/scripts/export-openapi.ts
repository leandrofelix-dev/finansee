import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openapiSpec } from "../src/http/routes/v1/openapi.js";

const root = dirname(fileURLToPath(import.meta.url));
const target = join(root, "..", "openapi.json");

writeFileSync(target, `${JSON.stringify(openapiSpec, null, 2)}\n`, "utf8");
console.log(`Wrote ${target}`);
