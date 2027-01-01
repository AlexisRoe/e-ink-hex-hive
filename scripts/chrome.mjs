// Drives headless Chrome over the DevTools protocol, without dependencies
// (Node's built-in WebSocket). Chrome's path can be set with CHROME_PATH.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Repeats `check` until it returns something truthy; fails after `timeoutMs`. */
export async function waitFor(what, check, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const result = await check().catch(() => null);

    if (result) return result;

    await sleep(100);
  }

  throw new Error(`Timed out waiting for ${what}`);
}

/** Starts Chrome on `port` and returns functions to control its page. */
export async function startChrome(port) {
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${mkdtempSync(join(tmpdir(), "hive-chrome-"))}`,
      "--no-first-run",
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  process.on("exit", () => chrome.kill());

  const page = await waitFor("Chrome", async () => {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();

    return targets.find((target) => target.type === "page");
  });
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener("open", open, { once: true }));

  let id = 0;
  const pending = new Map();
  const logs = [];
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);

    if (message.id) {
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    } else if (["Runtime.exceptionThrown", "Log.entryAdded"].includes(message.method)) {
      logs.push(JSON.stringify(message.params).slice(0, 300));
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, ({ error, result }) =>
        error ? reject(new Error(`${method}: ${error.message}`)) : resolve(result),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const options = { expression, awaitPromise: true, returnByValue: true };
    const { result, exceptionDetails } = await send("Runtime.evaluate", options);

    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }

    return result.value;
  };

  await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Log.enable")]);

  return {
    send,
    evaluate,
    logs,
    /** Clicks the first button in `within` with this text or accessible name. */
    click: (name, within = "button") =>
      evaluate(
        `(() => { const name = ${JSON.stringify(name)}; const el = [...document.querySelectorAll(${JSON.stringify(within)})].find((e) => e.textContent.trim() === name || e.getAttribute("aria-label") === name); if (!el) throw new Error("no button " + name); el.click(); return true; })()`,
      ),
    /** Taps the centre of a space, which must hold a tile or a target. */
    tap: (space) =>
      evaluate(
        `(() => { const at = ${JSON.stringify(space)}; const el = document.querySelector('[data-target="' + at + '"]') ?? document.querySelector('[data-space="' + at + '"] polygon'); if (!el) throw new Error("no space " + at); const r = el.getBoundingClientRect(); const init = { bubbles: true, pointerId: 1, pointerType: "touch", clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; const svg = document.querySelector("svg.board"); svg.setPointerCapture = () => {}; svg.dispatchEvent(new PointerEvent("pointerdown", init)); svg.dispatchEvent(new PointerEvent("pointerup", init)); return true; })()`,
      ),
    close: () => {
      socket.close();
      chrome.kill();
    },
  };
}
