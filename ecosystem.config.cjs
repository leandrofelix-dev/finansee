const path = require("path");

const root = __dirname;

/**
 * Produção: exige build prévio na raiz do monorepo.
 *
 *   npm ci
 *   npm run build
 *   pm2 start ecosystem.config.cjs
 *   pm2 reload ecosystem.config.cjs --update-env   # após novo deploy
 *
 * PostgreSQL continua fora do PM2 (Docker/local).
 */
/** @type {import('pm2').StartOptions[]} */
const apps = [
  {
    name: "finances-api",
    cwd: path.join(root, "api"),
    script: "dist/server.js",
    interpreter: "node",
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
    args: "run preview -- --host 0.0.0.0 --port 5173",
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
