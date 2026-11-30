#!/usr/bin/env node
// Minimal static server for the exported site in ./out (no dependencies).
// Usage: node scripts/serve-static.mjs [--port 4172] [--host 127.0.0.1]
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createGzip } from "node:zlib";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const PORT = Number(opt("--port", process.env.PORT ?? 4172));
const HOST = opt("--host", process.env.HOST ?? "127.0.0.1");
const ROOT = resolve(opt("--dir", "out"));

if (!existsSync(ROOT)) {
  console.error(`No build found at ${ROOT}. Run "pnpm build" first.`);
  process.exit(1);
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
};
const COMPRESSIBLE = new Set([".html", ".js", ".css", ".json", ".txt", ".svg", ".glb"]);

function resolvePath(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  let p = join(ROOT, clean);
  if (!p.startsWith(ROOT + sep) && p !== ROOT) return null;
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html");
  else if (!existsSync(p) && existsSync(`${p}.html`)) p = `${p}.html`;
  return existsSync(p) ? p : null;
}

const server = createServer((req, res) => {
  const url = req.url ?? "/";
  // directory URLs without a trailing slash -> redirect (matches trailingSlash: true)
  const bare = url.split("?")[0];
  if (!extname(bare) && !bare.endsWith("/") && existsSync(join(ROOT, bare))) {
    res.writeHead(308, { Location: `${bare}/${url.slice(bare.length)}` });
    res.end();
    return;
  }
  let file = resolvePath(url);
  let status = 200;
  if (!file) {
    file = join(ROOT, "404.html");
    status = 404;
  }
  const ext = extname(file);
  const headers = {
    "Content-Type": TYPES[ext] ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cache-Control": url.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
  };
  const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
  if (gzip) {
    headers["Content-Encoding"] = "gzip";
    headers["Vary"] = "Accept-Encoding";
  } else {
    headers["Content-Length"] = statSync(file).size;
  }
  res.writeHead(status, headers);
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(file);
  (gzip ? stream.pipe(createGzip({ level: 6 })) : stream).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Serving ${ROOT} at http://${HOST}:${PORT}/`);
});
