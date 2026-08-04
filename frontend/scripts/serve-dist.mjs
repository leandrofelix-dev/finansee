import { createServer, request as httpRequest } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const frontendRoot = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const distDir = join(frontendRoot, "dist");
const apiTarget = new URL(process.env.FINANSEE_API_PROXY_URL ?? "http://127.0.0.1:3001");
const host = process.env.FINANSEE_FRONTEND_HOST ?? "0.0.0.0";
const port = Number(process.env.FINANSEE_FRONTEND_PORT ?? 5173);

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function proxy(req, res) {
  const incoming = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  const headers = { ...req.headers, host: apiTarget.host };

  const upstream = httpRequest(
    {
      hostname: apiTarget.hostname,
      port: apiTarget.port || (apiTarget.protocol === "https:" ? 443 : 80),
      path: `${incoming.pathname}${incoming.search}`,
      method: req.method,
      headers,
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    }
  );

  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
    }
    res.end("Bad Gateway");
  });

  req.pipe(upstream);
}

function serveStatic(req, res) {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://local").pathname);
  let filePath = join(distDir, pathname === "/" ? "index.html" : pathname.replace(/^\//, ""));

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403).end("Forbidden");
    return;
  }

  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(distDir, "index.html");
  }

  if (!existsSync(filePath)) {
    res.writeHead(404).end("Not Found");
    return;
  }

  const type = MIME[extname(filePath)] ?? "application/octet-stream";
  res.writeHead(200, { "Content-Type": type });
  createReadStream(filePath).pipe(res);
}

createServer((req, res) => {
  const pathname = req.url?.split("?")[0] ?? "/";
  if (pathname.startsWith("/api") || pathname.startsWith("/uploads")) {
    proxy(req, res);
    return;
  }
  serveStatic(req, res);
}).listen(port, host, () => {
  console.log(`Frontend on http://${host}:${port} (proxy /api -> ${apiTarget.origin})`);
});
