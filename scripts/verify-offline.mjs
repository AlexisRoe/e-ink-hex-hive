// Proves that the production build works without a network and updates itself: serves
// dist/ with the production headers, installs the app in headless Chrome, stops the
// server, reloads and plays on. Then it puts a newer build online and waits until the
// app has switched to it by itself, with the running game. Usage: npm run build && npm run verify:offline
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sleep, startChrome, waitFor } from "./chrome.mjs";
import { createStaticServer } from "./static-server.mjs";

const DIST = join(import.meta.dirname, "../dist");

/** Directory being served; changes when a new version goes online. */
let served = DIST;

const server = createStaticServer(() => served);

/** Stops with an error unless `actual` is `expected`. */
function check(what, actual, expected) {
  if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`);

  console.log(`ok  ${what}`);
}

await new Promise((listening) => server.listen(0, listening));
/** Free port chosen by the system; the update is served on the same one. */
const PORT = server.address().port;
const URL_BASE = `http://localhost:${PORT}/`;
const page = await startChrome();
const isReady = () => page.evaluate(`Boolean(document.querySelector("svg.board"))`);
const countTiles = () => page.evaluate(`document.querySelectorAll("[data-space]").length`);
const WHITE_TRAY = ".panel:not(.top) button";
const BLACK_TRAY = ".panel.top button";

await page.send("Page.navigate", { url: URL_BASE });
await waitFor("the app", isReady);
await waitFor("the service worker", () =>
  page.evaluate("Boolean(navigator.serviceWorker.controller)"),
);
await page.click("Grasshopper, 3 left", WHITE_TRAY);
await sleep(100);
await page.tap("0,0");
await sleep(100);
check("a tile can be placed online", await countTiles(), 1);

server.closeAllConnections();
await new Promise((closed) => server.close(closed));
const isServerDown = await fetch(URL_BASE).then(
  () => false,
  () => true,
);
check("the server is stopped", isServerDown, true);

await page.evaluate(`document.querySelector("svg.board").remove(); true`);
await page.send("Page.reload");
await waitFor("the app to start offline", isReady);
check("the running game is restored offline", await countTiles(), 1);
await page.evaluate(`document.fonts.load('16px "Atkinson Hyperlegible"').then(() => true)`);
check(
  "the font is available offline",
  await page.evaluate(
    `[...document.fonts].some((font) => font.family.includes("Atkinson") && font.status === "loaded")`,
  ),
  true,
);
await page.click("Spider, 2 left", BLACK_TRAY);
await sleep(100);
await page.tap("1,-1");
await sleep(100);
check("the game goes on offline", await countTiles(), 2);

/** Script the page runs; its name contains a hash of the build. */
const runningScript = () =>
  page.evaluate(`document.querySelector('script[type="module"]').src`).catch(() => null);
const oldScript = await runningScript();

// Every build contains its build time, so building again makes a new version.
served = mkdtempSync(join(tmpdir(), "hive-update-"));
execFileSync("npx", ["vite", "build", "--outDir", served, "--emptyOutDir"], {
  cwd: join(DIST, ".."),
  stdio: "ignore",
});
await new Promise((listening) => server.listen(PORT, listening));
await page.evaluate(`window.dispatchEvent(new Event("online"))`);
await waitFor("the new version", async () => {
  const script = await runningScript();

  return script !== null && script !== oldScript && (await isReady());
});
check("a new version installs itself when online again", true, true);
check("the running game survives the update", await countTiles(), 2);
server.closeAllConnections();
server.close();

page.close();
