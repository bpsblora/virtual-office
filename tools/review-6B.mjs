// Optional browser test, run by realtime/test/worker.mjs against a disposable local Worker.
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const site = "http://127.0.0.1:3000";
const worker = "http://127.0.0.1:8787/desks";

export async function review() {
  // Serve the document over loopback so Chrome applies normal local network permissions.
  const html = readFileSync(new URL("../index.html", import.meta.url));
  const server = createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(html);
  });
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-background-networking"] });
  const errors = [], writes = [], events = [];
  async function open(actor) {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(8000);
    page.on("console", msg => { if (msg.type() === "error") console.log(msg.text().slice(0,220)); });
    page.on("pageerror", error => errors.push(error.message));
    page.on("websocket", socket => {
      if (socket.url() !== "ws://127.0.0.1:8787/ws") errors.push(socket.url());
      socket.on("framereceived", frame => events.push([actor, JSON.parse(frame.payload)]));
    });
    await page.route("**/*", route => {
      const request = route.request(), url = new URL(request.url());
      if (url.href === worker) {
        if (request.method() === "POST") writes.push(request.postDataJSON());
        return route.continue();
      }
      if (url.origin === site && request.method() === "GET" && /^\/[a-z0-9_./-]*$/i.test(url.pathname)) {
        if (url.pathname === "/") return route.continue();
        if (url.pathname === "/js/network/config.js")
          return route.fulfill({ contentType: "text/javascript", body: 'export const ENDPOINT = "/blocked";' });
        if (url.pathname !== "/blocked")
          return route.fulfill({ path: fileURLToPath(new URL(".." + url.pathname, import.meta.url)) });
      }
      errors.push(url.pathname);
      return route.abort();
    });
    await page.addInitScript(() => {
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args);
          window.testSocket = this;
        }
      };
    });
    await page.goto(site + "/?demo&sync=" + actor);
    await page.locator("#mode-badge").filter({ hasText: "Demo " + actor.toUpperCase() + " · Live" }).waitFor().catch(async error => {
      console.log(errors, await page.textContent("#mode-badge"), await page.textContent("#load"));
      throw error;
    });
    await page.click("#account");
    await page.click("#sign-in");
    await page.locator("#account.signed").waitFor();
    await page.click("#search");
    await page.fill("#query", "ipds-6");
    await page.locator('[data-desk="ipds-6"]').click();
    await page.locator('#book[data-action="reserve"]').waitFor();
    return page;
  }
  try {
    server.listen(3000, "127.0.0.1");
    await once(server, "listening");
    const [a, b] = await Promise.all([open("a"), open("b")]);
    await a.click("#book");
    await b.locator("#availability.busy").waitFor({ timeout: 4000 });
    assert.equal(await b.textContent("#occupant"), "Demo A");
    await a.locator("#my-desk").click();
    await a.locator('#book[data-action="cancel"]').click();
    await a.click("#release");
    await b.locator("#availability.free").waitFor({ timeout: 4000 });
    assert.deepEqual(events.map(([actor]) => actor).sort(), ["a", "a", "b", "b"]);
    await a.click("#search");
    await a.fill("#query", "ipds-6");
    await a.locator('[data-desk="ipds-6"]').click();
    // Trigger server-side rejection of a write to the read-only channel.
    await b.evaluate(() => window.testSocket.send("invalid"));
    await b.locator("#mode-badge").filter({ hasText: "Berkala" }).waitFor().catch(async error => {
      console.log(await b.textContent("#mode-badge"), await b.evaluate(() => window.testSocket.readyState), errors);
      throw error;
    });
    await a.click("#book");
    await b.locator("#mode-badge").filter({ hasText: "Live" }).waitFor();
    await b.locator("#availability.busy").waitFor({ timeout: 4000 });
    assert.equal(events.filter(([actor]) => actor === "b").length, 2);
    assert.deepEqual(writes.map(change => change.action), ["reserve", "cancel", "reserve"]);
    for (const change of writes) assert.deepEqual(Object.keys(change).sort(), ["action", "actor", "day", "deskId"]);
    assert.deepEqual(errors, []);
  } finally {
    server.close();
    await browser.close();
  }
}
