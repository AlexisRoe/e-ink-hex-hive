// Serves a build like Cloudflare does: headers from _headers, index.html for unknown paths.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { headersFor, readHeaderRules } from "./headers.mjs";

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

/** Cloudflare's own default for static files. */
const DEFAULT_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/** Creates a server for the directory `getDirectory` returns; it can change while running. */
export function createStaticServer(getDirectory) {
  return createServer((request, response) => {
    const directory = getDirectory();
    const path = normalize(new URL(request.url, "http://localhost").pathname);
    const send = (file) => {
      const body = readFileSync(join(directory, file));
      response.writeHead(200, {
        "Cache-Control": DEFAULT_CACHE_CONTROL,
        ...headersFor(readHeaderRules(join(directory, "_headers")), path),
        "Content-Type": CONTENT_TYPES[extname(file)] ?? "text/plain",
      });
      response.end(body);
    };

    try {
      send(path === "/" ? "/index.html" : path);
    } catch {
      send("/index.html");
    }
  });
}
