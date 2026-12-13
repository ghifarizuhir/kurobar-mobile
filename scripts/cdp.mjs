#!/usr/bin/env node
// Tiny CDP helper for the Tauri Android WebView.
//
// Usage:
//   node scripts/cdp.mjs eval "document.body.innerText"
//   node scripts/cdp.mjs click "Save"
//   node scripts/cdp.mjs fill "Write a note" "smoke test"
//   node scripts/cdp.mjs wait "smoke test" 20
//
// Requires `adb forward tcp:$CDP_PORT localabstract:webview_devtools_remote_$PID`.

const port = process.env.CDP_PORT || "9225";
const base = `http://127.0.0.1:${port}`;

async function target() {
  const deadline = Date.now() + 10_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const targets = await (await fetch(`${base}/json`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw lastError || new Error("no CDP page target");
}

const page = await target();
const ws = new WebSocket(page.webSocketDebuggerUrl);
let nextId = 0;
const pending = new Map();

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

ws.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  const entry = pending.get(message.id);
  if (!entry) return;
  pending.delete(message.id);
  if (message.error) entry.reject(new Error(message.error.message));
  else entry.resolve(message.result);
});

await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve, { once: true });
  ws.addEventListener("error", reject, { once: true });
});

await send("Runtime.enable");

async function evaluate(expression) {
  const response = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.exceptionDetails) {
    const description =
      response.exceptionDetails.exception?.description ||
      response.exceptionDetails.text ||
      "evaluation failed";
    throw new Error(description);
  }
  return response.result?.value;
}

const [command, ...args] = process.argv.slice(2);

function findButtonExpression(needle) {
  return `(() => {
    const needle = ${JSON.stringify(needle)}.toLowerCase();
    const buttons = Array.from(document.querySelectorAll("button"));
    const el = buttons.find((b) => (b.textContent || "").trim().toLowerCase().includes(needle));
    if (!el) return false;
    el.click();
    return true;
  })()`;
}

function fillExpression(needle, value) {
  return `(() => {
    const needle = ${JSON.stringify(needle)}.toLowerCase();
    const inputs = Array.from(document.querySelectorAll("input, textarea"));
    const el = inputs.find((i) => {
      const haystack = ((i.getAttribute("placeholder") || "") + " " + (i.getAttribute("aria-label") || "")).toLowerCase();
      return haystack.includes(needle);
    });
    if (!el) return false;
    const setter = Object.getOwnPropertyDescriptor(
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
      "value"
    ).set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`;
}

try {
  if (command === "eval") {
    console.log(JSON.stringify(await evaluate(args.join(" "))));
  } else if (command === "click") {
    const clicked = await evaluate(findButtonExpression(args.join(" ")));
    if (!clicked) {
      console.error(`button not found: ${args.join(" ")}`);
      process.exit(2);
    }
    console.log("clicked");
  } else if (command === "fill") {
    const [needle, value] = args;
    const filled = await evaluate(fillExpression(needle, value));
    if (!filled) {
      console.error(`input not found: ${needle}`);
      process.exit(2);
    }
    console.log("filled");
  } else if (command === "wait") {
    const needle = args[0];
    const seconds = Number(args[1] || 20);
    const deadline = Date.now() + seconds * 1000;
    while (Date.now() < deadline) {
      const text = await evaluate("document.body.innerText");
      if (String(text).toLowerCase().includes(needle.toLowerCase())) {
        console.log("found");
        process.exit(0);
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    console.error(`text not found within ${seconds}s: ${needle}`);
    process.exit(1);
  } else {
    console.error("usage: cdp.mjs eval|click|fill|wait ...");
    process.exit(64);
  }
} finally {
  ws.close();
}
