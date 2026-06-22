const path = require("path");

const root = __dirname;

/**
 * Produção: exige build prévio na raiz do monorepo.
 *
 *   npm ci
 *   npm run build
 *   nvm use 24.16.0
 *   pm2 start ecosystem.config.cjs
 *   pm2 reload ecosystem.config.cjs --update-env   # após novo deploy
 *
 * PM2 deve rodar com Node 24 (mesmo do .nvmrc). Se o daemon foi iniciado com Node 20,
 * faça: pm2 kill && nvm use && pm2 start ecosystem.config.cjs
 *
 * PostgreSQL continua fora do PM2 (Docker/local).
 */
/** @type {import('pm2').StartOptions[]} */
const apps = [
  {
    name: "finances-api",
    cwd: path.join(root, "api"),
    script: "dist/server.js",
    interpreter: process.env.NODE_BIN || "node",
    env_file: path.join(root, "api", ".env"),
    env: {
      NODE_ENV: "production",
    },
    watch: false,
    autorestart: true,
    max_restarts: 10,
    merge_logs: true,
    time: true,
  },
  {
    name: "finances-frontend",
    cwd: path.join(root, "frontend"),
    script: "npm",
    args: "run start:prod",
    env_file: path.join(root, "frontend", ".env"),
    env: {
      NODE_ENV: "production",
    },
    watch: false,
    autorestart: true,
    max_restarts: 10,
    merge_logs: true,
    time: true,
  },
];

module.exports = { apps };
