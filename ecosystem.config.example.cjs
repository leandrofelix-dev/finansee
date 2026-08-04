const path = require("path");

const root = __dirname;

/**
 * Configuração PM2 de produção — fica só no servidor (não versionada).
 *
 * Primeira vez no servidor:
 *   cp ecosystem.config.example.cjs ecosystem.config.cjs
 *   # edite os valores FINANSEE_* abaixo
 *   export NODE_BIN="$(which node)"   # após nvm use (ver .nvmrc)
 *   pm2 start ecosystem.config.cjs
 *
 * Deploys seguintes (na máquina local):
 *   cp .deploy.env.example .deploy.env   # uma vez
 *   npm run release
 *
 * PM2 deve usar o Node do .nvmrc. Se o daemon foi iniciado com outra versão:
 *   pm2 kill && nvm use && pm2 start ecosystem.config.cjs
 */

/** @type {Record<string, string>} */
const apiEnv = {
  NODE_ENV: "production",
  FINANSEE_API_PORT: "3001",
  FINANSEE_DATABASE_URL: "postgresql://USER:PASS@HOST:5432/finances?schema=public",
  FINANSEE_BETTER_AUTH_SECRET: "troque-este-segredo",
  FINANSEE_BETTER_AUTH_URL: "https://seu-dominio.example",
  FINANSEE_BETTER_AUTH_TRUSTED_ORIGINS: "https://seu-dominio.example",
  FINANSEE_CORS_ORIGIN: "https://seu-dominio.example",
  FINANSEE_VAPID_PUBLIC_KEY: "",
  FINANSEE_VAPID_PRIVATE_KEY: "",
  FINANSEE_VAPID_SUBJECT: "mailto:noreply@seu-dominio.example",
  FINANSEE_PUSH_SYNC_INTERVAL_MS: "3600000",
};

/** @type {Record<string, string>} */
const frontendEnv = {
  NODE_ENV: "production",
  FINANSEE_API_PROXY_URL: "http://127.0.0.1:3001",
  FINANSEE_FRONTEND_HOST: "0.0.0.0",
  FINANSEE_FRONTEND_PORT: "5173",
};

/** @type {import('pm2').StartOptions[]} */
const apps = [
  {
    name: "finances-api",
    cwd: path.join(root, "api"),
    script: "dist/server.js",
    interpreter: process.env.NODE_BIN || "node",
    env: apiEnv,
    watch: false,
    autorestart: true,
    max_restarts: 10,
    merge_logs: true,
    time: true,
  },
  {
    name: "finances-frontend",
    cwd: path.join(root, "frontend"),
    script: "scripts/serve-dist.mjs",
    interpreter: process.env.NODE_BIN || "node",
    env: frontendEnv,
    watch: false,
    autorestart: true,
    max_restarts: 10,
    merge_logs: true,
    time: true,
  },
];

module.exports = { apps, apiEnv, frontendEnv };
