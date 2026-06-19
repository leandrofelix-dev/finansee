#!/usr/bin/env node
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const root = join(process.cwd(), "src");

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.tsx?$/.test(entry)) files.push(full);
  }
  return files;
}

const replacements = [
  [/^"use client";\n\n/m, ""],
  [/import Link from "next\/link";/g, 'import { Link } from "react-router-dom";'],
  [/import \{ useRouter \} from "next\/navigation";/g, 'import { useNavigate } from "react-router-dom";'],
  [/import \{ usePathname \} from "next\/navigation";/g, 'import { useLocation } from "react-router-dom";'],
  [/const router = useRouter\(\);/g, "const navigate = useNavigate();"],
  [/router\.push\(/g, "navigate("],
  [/router\.replace\(/g, "navigate("],
  [/router\.refresh\(\);?/g, ""],
  [/const pathname = usePathname\(\);/g, "const { pathname } = useLocation();"],
  [/\bfetch\("\/api\//g, 'apiFetchJson("'],
  [/\bfetch\(`\/api\//g, "apiFetchJson(`"],
  [/href=\{/g, "to={"],
  [/eslint-disable-next-line @next\/next\/no-img-element\n\s*/g, ""],
];

function migrate(content, file) {
  let next = content;
  for (const [pattern, replacement] of replacements) {
    next = next.replace(pattern, replacement);
  }

  const usesApiFetch = next.includes('apiFetchJson("') || next.includes("apiFetchJson(`");
  const hasApiFetchImport = next.includes("@/lib/api-helpers");
  if (usesApiFetch && !hasApiFetchImport) {
    next = `import { apiFetchJson } from "@/lib/api-helpers";\n${next}`;
  }

  if (file.includes("AuthGuard")) {
    next = next.replace(
      /navigate\(`\/auth\/login\?redirect=\$\{encodeURIComponent\(currentPath\)\}`\);/,
      'navigate(`/auth/login?redirect=${encodeURIComponent(currentPath)}`, { replace: true });'
    );
  }

  return next;
}

for (const file of walk(join(root, "components")).concat(walk(join(root, "context")))) {
  const original = readFileSync(file, "utf8");
  const updated = migrate(original, file);
  if (updated !== original) writeFileSync(file, updated);
}

console.log("Migration complete");
