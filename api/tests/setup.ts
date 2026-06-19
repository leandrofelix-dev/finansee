import "dotenv/config";

process.env.NODE_ENV ??= "test";
process.env.DATABASE_URL ??=
  "postgresql://postgres:postgres@192.168.0.100:5432/finances?schema=public";
process.env.BETTER_AUTH_SECRET ??= "test-secret";
process.env.BETTER_AUTH_URL ??= "http://localhost:3004";
process.env.CORS_ORIGIN ??= "http://localhost:5173";
