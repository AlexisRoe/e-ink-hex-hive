// Reads public/_headers, the file that tells Cloudflare which headers to send.
import { readFileSync } from "node:fs";

/** Returns the rules of a _headers file as a list of `{ path, headers }`. */
export function readHeaderRules(file) {
  const rules = [];

  for (const line of readFileSync(file, "utf8").split("\n")) {
    if (line.startsWith("/")) {
      rules.push({ path: line.trim(), headers: {} });
    } else if (line.includes(":")) {
      const colon = line.indexOf(":");
      rules.at(-1).headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
    }
  }

  return rules;
}

/** Returns the headers the rules give to `path`. Only exact paths and the rule for all files exist. */
export function headersFor(rules, path) {
  const matching = rules.filter((rule) => rule.path === "/*" || rule.path === path);

  return Object.assign({}, ...matching.map((rule) => rule.headers));
}
