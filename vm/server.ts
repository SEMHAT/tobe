// ToBe sur un serveur classique (Oracle Cloud gratuit), sans Vercel.
// Reprend exactement le comportement de vercel.json : mêmes fonctions (api/handler.ts, api/seo.ts),
// mêmes réécritures d'adresses, mêmes en-têtes. Lancement : npx tsx vm/server.ts
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import apiHandler from "../api/handler.js";
import seoHandler from "../api/seo.js";

const PORT = Number(process.env.PORT ?? 8787);
const DIST = path.resolve(process.cwd(), "dist");

const SEO_EXACT = new Set(["/", "/observatoire", "/securite", "/confidentialite", "/explorer", "/prestataires", "/organiser", "/evenements-a-lome"]);
const SEO_PREFIX = /^\/(evenement|vote|cagnotte)\/[^/]+$/;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2", ".woff": "font/woff", ".glb": "model/gltf-binary", ".bin": "application/octet-stream", ".wasm": "application/wasm",
};

function commonHeaders(res: http.ServerResponse) {
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("x-frame-options", "SAMEORIGIN");
  res.setHeader("referrer-policy", "strict-origin-when-cross-origin");
  res.setHeader("permissions-policy", "camera=(self), geolocation=(self), microphone=(), payment=()");
  res.setHeader("content-security-policy", "frame-ancestors 'self'; base-uri 'self'; object-src 'none'");
}

function sendFile(res: http.ServerResponse, file: string, pathname: string) {
  const ext = path.extname(file).toLowerCase();
  res.setHeader("content-type", TYPES[ext] ?? "application/octet-stream");
  if (pathname.startsWith("/assets/")) res.setHeader("cache-control", "public, max-age=31536000, immutable");
  else if (pathname.startsWith("/models/")) res.setHeader("cache-control", "public, max-age=2592000");
  else if (pathname === "/sw.js") res.setHeader("cache-control", "no-cache");
  if (path.basename(file) === "app.html") res.setHeader("x-robots-tag", "noindex");
  fs.createReadStream(file).pipe(res);
}

/** Fichier public existant dans dist/ (jamais en dehors). */
function staticFile(pathname: string): string | null {
  const file = path.resolve(DIST, "." + decodeURIComponent(pathname));
  if (!file.startsWith(DIST + path.sep)) return null;
  try {
    return fs.statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    commonHeaders(res);
    const url = new URL(req.url ?? "/", "http://localhost");
    const p = url.pathname;

    if (p === "/healthz") {
      res.setHeader("content-type", "text/plain");
      return res.end("ok");
    }
    if (p === "/api" || p.startsWith("/api/")) return await apiHandler(req as never, res);
    if (p === "/sitemap.xml") {
      req.url = "/api/seo?kind=sitemap";
      return await seoHandler(req, res);
    }
    if (SEO_EXACT.has(p) || SEO_PREFIX.test(p)) {
      req.url = `/api/seo?p=${encodeURIComponent(p)}`;
      return await seoHandler(req, res);
    }
    if (p === "/index.html") return sendFile(res, path.join(DIST, "app.html"), "/app.html");

    const file = staticFile(p);
    if (file) return sendFile(res, file, p);

    // Application (routes côté navigateur) ; les fichiers absents (avec extension) donnent 404.
    if (!/^\/(api|assets|models)\//.test(p) && !path.extname(p)) return sendFile(res, path.join(DIST, "app.html"), "/app.html");
    res.statusCode = 404;
    res.setHeader("content-type", "text/plain; charset=utf-8");
    res.end("Introuvable");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.statusCode = 500;
    res.end("Erreur interne");
  }
});

server.listen(PORT, () => console.log(`ToBe en ligne sur le port ${PORT}`));
