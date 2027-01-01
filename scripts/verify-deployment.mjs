// Checks that a site runs the expected commit and works: version, headers, caching,
// manifest and icons, HTTPS redirect, and in Chrome starting, playing and reloading
// without a network. Read-only and without dependencies.
// Usage: npm run verify:deployment -- <url> <commit> [version] [--wait <minutes>]
// The version defaults to the one in package.json. --wait polls until the commit is live.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { sleep, startChrome, waitFor } from "./chrome.mjs";
import { headersFor, readHeaderRules } from "./headers.mjs";
import { startNetworkSwitch } from "./network-switch.mjs";

const ROOT = join(import.meta.dirname, "..");
const USER_AGENT = "deployment-check/1.0";
const POLL_INTERVAL_MS = 15_000;
const REQUEST_TIMEOUT_MS = 15_000;
const APP_TIMEOUT_MS = 30_000;
const SHA_PATTERN = /^[0-9a-f]{40}$/;
const WHITE_TRAY = ".panel:not(.top) button";

/** The site answered with a bot check, so nothing can be said about the deployment. */
class BlockedError extends Error {
  constructor(details) {
    super(
      `Cloudflare blocked this check (${details}). This says nothing about the deployment. Run the workflow again or run the script on another machine.`,
    );
  }
}

const failures = [];

/** Reports one result; a failure does not stop the other checks. */
function check(what, isOk, details = "") {
  console.log(`${isOk ? "ok  " : "FAIL"} ${what}${isOk || !details ? "" : `: ${details}`}`);

  if (!isOk) failures.push(what);
}

/** Requests `url` like a client without a cache; recognises Cloudflare's bot check. */
async function get(url, redirect = "follow") {
  const response = await fetch(url, {
    redirect,
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const mitigated = response.headers.get("cf-mitigated");

  if (response.status === 403 || mitigated) {
    throw new BlockedError(`HTTP ${response.status}, cf-mitigated: ${mitigated ?? "not set"}`);
  }

  return response;
}

/** Returns the version.json of the site, or why there is none. */
async function readLiveVersion(origin) {
  try {
    const response = await get(`${origin}/version.json`);
    const body = await response.text();

    // Unknown paths are answered with the app, so an old version sends HTML here.
    if (!response.headers.get("content-type")?.includes("json")) {
      return { problem: `no version.json yet (HTTP ${response.status})` };
    }

    return { live: JSON.parse(body) };
  } catch (error) {
    if (error instanceof BlockedError) throw error;

    return { problem: `version.json cannot be read (${error.cause?.code ?? error.message})` };
  }
}

/** Polls until the site runs `commit`; returns its version.json. */
async function waitForCommit(origin, commit, waitMinutes) {
  const deadline = Date.now() + waitMinutes * 60_000;

  while (true) {
    const { live, problem } = await readLiveVersion(origin);

    if (live?.commit === commit) return live;

    const state = problem ?? `the site runs commit ${JSON.stringify(live?.commit)}`;

    if (Date.now() + POLL_INTERVAL_MS > deadline) {
      throw new Error(`Commit ${commit} is not live after ${waitMinutes} minutes: ${state}`);
    }

    console.log(`... waiting for ${commit.slice(0, 7)}: ${state}`);
    await sleep(POLL_INTERVAL_MS);
  }
}

/** Whether a browser has to ask the server before it uses its copy. */
function isRevalidated(cacheControl) {
  const directives = (cacheControl ?? "").split(",").map((directive) => directive.trim());

  return (
    directives.includes("no-cache") ||
    directives.includes("no-store") ||
    (directives.includes("max-age=0") && directives.includes("must-revalidate"))
  );
}

async function checkFiles(origin, commit) {
  const page = await get(`${origin}/`);
  const html = await page.text();
  const expected = headersFor(readHeaderRules(join(ROOT, "public/_headers")), "/");

  for (const [name, value] of Object.entries(expected)) {
    const actual = page.headers.get(name);
    check(`header ${name}`, actual === value, `expected "${value}", got "${actual}"`);
  }

  for (const path of ["/", "/index.html", "/sw.js", "/version.json"]) {
    const cacheControl = (await get(origin + path, "manual")).headers.get("cache-control");
    check(`${path} is revalidated`, isRevalidated(cacheControl), `Cache-Control: ${cacheControl}`);
  }

  const script = html.match(/<script type="module"[^>]* src="([^"]+)"/)?.[1];
  const code = script ? await (await get(new URL(script, origin))).text() : "";
  check("the app itself is built from the commit", code.includes(commit), `script ${script}`);

  await checkManifest(origin, html);
}

async function checkManifest(origin, html) {
  const href = html.match(/<link rel="manifest" href="([^"]+)"/)?.[1];
  const url = new URL(href ?? "/manifest.webmanifest", origin);
  const manifest = await (await get(url)).json().catch(() => null);
  const icons = manifest?.icons ?? [];
  check("the manifest names icons", icons.length > 0);

  for (const { src, type } of icons) {
    const icon = await get(new URL(src, url));
    const actual = icon.headers.get("content-type");
    const size = (await icon.arrayBuffer()).byteLength;
    check(
      `icon ${src}`,
      icon.ok && actual === type && size > 0,
      `HTTP ${icon.status}, ${actual}, ${size} bytes`,
    );
  }
}

async function checkHttpsRedirect(origin) {
  const { protocol, host } = new URL(origin);

  if (protocol !== "https:") {
    console.log("skip HTTP redirects to HTTPS: the checked site uses HTTP");

    return;
  }

  const response = await get(`http://${host}/`, "manual");
  const location = response.headers.get("location");
  check(
    "HTTP redirects to HTTPS",
    [301, 308].includes(response.status) && location === `${origin}/`,
    `HTTP ${response.status}, Location: ${location}`,
  );
}

/** Plays in a fresh Chrome whose network can be cut off. */
async function checkInChrome(origin) {
  const network = await startNetworkSwitch(origin);
  const page = await startChrome(network.chromeArgs);
  const isReady = () => page.evaluate(`Boolean(document.querySelector("svg.board"))`);
  const countTiles = () => page.evaluate(`document.querySelectorAll("[data-space]").length`);
  // version.json is not in the service worker's cache, so this needs the network.
  const isOnline = () =>
    page.evaluate(
      `fetch("/version.json", { cache: "no-store" }).then((response) => response.ok, () => false)`,
    );

  await page.send("Page.navigate", { url: `${origin}/` });
  await waitFor("the app", isReady, APP_TIMEOUT_MS).catch(async (error) => {
    const isChallenge = await page.evaluate(
      `"_cf_chl_opt" in window || document.title === "Just a moment..."`,
    );

    throw isChallenge ? new BlockedError("challenge page in Chrome") : error;
  });
  check("the app starts", true);
  await waitFor(
    "the service worker",
    () => page.evaluate("Boolean(navigator.serviceWorker.controller)"),
    APP_TIMEOUT_MS,
  );
  check("the service worker takes control", true);

  await page.click("Grasshopper, 3 left", WHITE_TRAY);
  await sleep(100);
  await page.tap("0,0");
  await sleep(100);
  check("a tile can be placed", (await countTiles()) === 1);

  // Cloudflare's injected inline script, which the CSP blocks, is a log entry and no exception.
  const exceptions = page.logs.filter((entry) => entry.includes('"exceptionDetails"'));
  check("no uncaught errors", exceptions.length === 0, exceptions.join("\n"));

  check("Chrome has a network before it is cut off", await isOnline());
  await network.cutOff();
  check("Chrome has no network afterwards", !(await isOnline()));

  await page.evaluate(`document.querySelector("svg.board").remove(); true`);
  await page.send("Page.reload");
  await waitFor("the app to start offline", isReady, APP_TIMEOUT_MS);
  check("a reload without a network shows the game", (await countTiles()) === 1);
  check("there is still no network", !(await isOnline()));
  page.close();
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { wait: { type: "string", default: "0" } },
  });
  const [url, commit, expectedVersion] = positionals;
  const waitMinutes = Number(values.wait);

  if (!URL.canParse(url) || !SHA_PATTERN.test(commit) || !(waitMinutes >= 0)) {
    throw new Error(
      "Usage: verify-deployment.mjs <url> <full commit SHA> [version] [--wait <minutes>]",
    );
  }

  const { origin } = new URL(url);
  const version =
    expectedVersion ?? JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;

  const live = await waitForCommit(origin, commit, waitMinutes);
  check(`commit ${commit}`, true);
  check(`version ${version}`, live.version === version, `got ${JSON.stringify(live.version)}`);
  await checkFiles(origin, commit);
  await checkHttpsRedirect(origin);
  await checkInChrome(origin);

  if (failures.length > 0) throw new Error(`Failed checks: ${failures.join("; ")}`);

  console.log(`${origin} runs ${version} (${commit.slice(0, 7)}) and works`);
}

await main().catch((error) => {
  // GitHub shows lines of this form on the summary page of the run.
  const prefix = process.env.GITHUB_ACTIONS ? "::error title=Deployment check::" : "";
  console.error(`${prefix}${error.message.replaceAll("\n", " ")}`);
  process.exit(1);
});
