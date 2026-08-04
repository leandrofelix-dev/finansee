import "../src/config/load-root-env.js";

process.env.NODE_ENV ??= "test";
process.env.FINANSEE_DATABASE_URL ??=
  "postgresql://postgres:postgres@localhost:5432/finances?schema=public";
process.env.FINANSEE_BETTER_AUTH_SECRET ??= "test-secret";
process.env.FINANSEE_BETTER_AUTH_URL ??= "http://localhost:3001";
process.env.FINANSEE_CORS_ORIGIN ??= "http://localhost:5173";
