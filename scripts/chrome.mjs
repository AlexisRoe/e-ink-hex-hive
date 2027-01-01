// Drives headless Chrome over the DevTools protocol, without dependencies
// (Node's built-in WebSocket). Chrome's path can be set with CHROME_PATH.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Chrome's start alone can take longer than 15 seconds on a busy CI machine. */
const CHROME_START_MS = 60_000;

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

/** Runs in the page: clicks the button with this text or accessible name. */
function clickInPage(name, within) {
  const button = [...document.querySelectorAll(within)].find(
    (element) => element.textContent.trim() === name || element.getAttribute("aria-label") === name,
  );

  if (!button) throw new Error(`no button ${name}`);

  button.click();
}

/** Runs in the page: taps the centre of a space, in the tutorial while it is open. */
function tapInPage(space) {
  const board = [...document.querySelectorAll("svg.board")].at(-1);
  const target = board.querySelector(`[data-target="${space}"]`);
  const element = target ?? board.querySelector(`[data-space="${space}"] polygon`);

  if (!element) throw new Error(`no space ${space}`);

  const rect = element.getBoundingClientRect();
  const at = {
    bubbles: true,
    pointerId: 1,
    pointerType: "touch",
    clientX: rect.x + rect.width / 2,
    clientY: rect.y + rect.height / 2,
  };
  // A synthetic pointer cannot be captured.
  board.setPointerCapture = () => {};
  board.dispatchEvent(new PointerEvent("pointerdown", at));
  board.dispatchEvent(new PointerEvent("pointerup", at));
}

/** Starts Chrome on a free port, with `extraArgs`, and returns functions to control its page. */
export async function startChrome(extraArgs = []) {
  const profile = mkdtempSync(join(tmpdir(), "hive-chrome-"));
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--hide-scrollbars",
      ...extraArgs,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  process.on("exit", () => chrome.kill());

  const page = await waitFor(
    "Chrome",
    async () => {
      // Chrome writes the port it chose into its profile.
      const [port] = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n");
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();

      return targets.find((target) => target.type === "page");
    },
    CHROME_START_MS,
  );
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener("open", open, { once: true }));

  let id = 0;
  const pending = new Map();
  const logs = [];
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);

    if (message.id) {
      const settle = pending.get(message.id);
      pending.delete(message.id);

      if (typeof settle === "function") settle(message);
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

  /** Calls `pageFunction` in the page with `args` passed as data, never as code. */
  const call = async (pageFunction, ...args) => {
    const { result: page } = await send("Runtime.evaluate", { expression: "globalThis" });
    const { exceptionDetails } = await send("Runtime.callFunctionOn", {
      functionDeclaration: pageFunction.toString(),
      objectId: page.objectId,
      arguments: args.map((value) => ({ value })),
      awaitPromise: true,
    });

    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
  };

  await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Log.enable")]);

  return {
    send,
    evaluate,
    logs,
    call,
    /** Clicks the first button in `within` with this text or accessible name. */
    click: (name, within = "button") => call(clickInPage, name, within),
    /** Taps the centre of a space, which must hold a tile or a target. */
    tap: (space) => call(tapInPage, space),
    close: () => {
      socket.close();
      chrome.kill();
    },
  };
}
