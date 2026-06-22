const path = require("path");

const root = __dirname;

/**
 * Produção: exige build prévio na raiz do monorepo.
 *
 *   ./scripts/deploy.sh
 *   export NODE_BIN="$(which node)"   # após nvm use 24.16.0
 *   pm2 start ecosystem.config.cjs
 *   pm2 reload ecosystem.config.cjs --update-env
 *
 * Os processos rodam via npm workspaces a partir da raiz — node_modules da raiz
 * é obrigatório (dependências hoisted). Não rode npm install só em api/ ou frontend/.
 *
 * PM2 deve usar Node 24. Se o daemon foi iniciado com Node 20:
 *   pm2 kill && nvm use && pm2 start ecosystem.config.cjs
 */
/** @type {import('pm2').StartOptions[]} */
const apps = [
  {
    name: "finances-api",
    cwd: root,
    script: "npm",
    args: "run start -w finances-api",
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
    cwd: root,
    script: "npm",
    args: "run start:prod -w finances-frontend",
    interpreter: process.env.NODE_BIN || "node",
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
