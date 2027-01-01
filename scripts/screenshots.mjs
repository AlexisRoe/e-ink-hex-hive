// Takes the README screenshots from a running `npm run preview` with headless Chrome.
// Usage: node scripts/screenshots.mjs [baseUrl] [outDir] [scenesFile]
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { sleep, startChrome, waitFor } from "./chrome.mjs";

const BASE = process.argv[2] ?? "http://localhost:4173/";
const OUT = resolve(process.argv[3] ?? "screenshots");
const SCENES = resolve(process.argv[4] ?? "scripts/screenshot-scenes.json");

/** Move lists shared with the tests, for scenes with a `game`. */
const GAMES = JSON.parse(
  readFileSync(join(import.meta.dirname, "../src/test/sample-games.json"), "utf8"),
);

/** Local storage of a scene. */
const storageOf = ({ storage = {}, game }) =>
  game
    ? {
        ...storage,
        hive_game_v1: {
          id: 1,
          names: ["White", "Black"],
          moves: GAMES[game],
          resigned: null,
          recorded: false,
        },
      }
    : storage;

/** Runs in the page: replaces the storage and removes the board, so the reload can be awaited. */
function resetPage(storage) {
  // Stops a running chess clock, which would save its game again during the reload.
  window.dispatchEvent(new Event("pagehide"));
  localStorage.clear();

  for (const [key, value] of Object.entries(storage)) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  document.querySelector("svg.board").remove();
}

/** Time for the page to settle after a step. */
const STEP_MS = 60;

const page = await startChrome();
const isReady = () => page.evaluate(`Boolean(document.querySelector("svg.board"))`);

// Scenes replace the storage, so the service worker of an earlier build must not interfere.
await page.send("Network.setBypassServiceWorker", { bypass: true });

for (const scene of JSON.parse(readFileSync(SCENES, "utf8"))) {
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: scene.width,
    height: scene.height,
    deviceScaleFactor: scene.scale ?? 1,
    mobile: false,
  });
  await page.send("Emulation.setTouchEmulationEnabled", { enabled: scene.touch ?? false });
  await page.send("Page.navigate", { url: BASE });
  await waitFor("the app", isReady);
  await page.call(resetPage, storageOf(scene));
  await page.send("Page.reload", { ignoreCache: true });
  await waitFor("the app", isReady);
  await page.evaluate("document.fonts.ready.then(() => true)");

  for (const step of scene.steps ?? []) {
    if (step.click) await page.click(step.click, step.within);

    if (step.tap) await page.tap(step.tap);

    await sleep(STEP_MS);
  }

  const shot = await page.send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(OUT, `${scene.name}.png`), Buffer.from(shot.data, "base64"));
  console.log(`saved ${scene.name}.png`);
}

if (page.logs.length) console.log(`console:\n${page.logs.join("\n")}`);

page.close();
