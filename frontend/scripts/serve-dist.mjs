import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serveEntry = [
  path.join(frontendRoot, "node_modules/serve/build/main.js"),
  path.join(frontendRoot, "../node_modules/serve/build/main.js"),
].find(existsSync);

if (!serveEntry) {
  console.error(
    "serve não encontrado. Rode `npm ci` na raiz do monorepo (não apenas em frontend/)."
  );
  process.exit(1);
}

const child = spawn(
  process.execPath,
  [serveEntry, "-s", "dist", "-l", "tcp://0.0.0.0:5173"],
  { cwd: frontendRoot, stdio: "inherit" }
);

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
