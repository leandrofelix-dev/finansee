const path = require("path");

const root = __dirname;

/**
 * Produção: exige build prévio.
 *
 *   cd api && npm run build
 *   cd frontend && npm run build
 *   pm2 start ecosystem.config.cjs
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
    script: path.join(root, "frontend", "node_modules", "vite", "bin", "vite.js"),
    args: "preview --host 0.0.0.0 --port 5173",
    interpreter: "node",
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
