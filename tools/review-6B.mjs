// Optional browser test, run by realtime/test/worker.mjs against a disposable local Worker.
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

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
  const changes = () => events.filter(([, data]) => data.type === "desk:changed");
  const count = (page, n) => page.locator("#presence-count").filter({ hasText: n + " hadir" }).waitFor();
  const peer = page => page.locator("#pins .peer");
  const pose = (page, mode) => page.locator('#pins .peer[data-pose="' + mode + '"]').waitFor({ timeout: 12000 });
  const positions = actor => events.filter(([to, msg]) => to === actor && msg.type === "position").map(([, msg]) => msg);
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
    assert.equal(await page.locator("#presence").isVisible(), false);
    assert.equal(await peer(page).isVisible(), false);
    await page.locator("#mode-badge").filter({ hasText: "Demo " + actor.toUpperCase() + " · Live" }).waitFor().catch(async error => {
      console.log(errors, await page.textContent("#mode-badge"), await page.textContent("#load"));
      throw error;
    });
    await page.click("#account");
    await page.click("#sign-in");
    await page.locator("#account.signed").waitFor();
    return page;
  }
  try {
    server.listen(3000, "127.0.0.1");
    await once(server, "listening");
    const [a, b] = await Promise.all([open("a"), open("b")]);
    await Promise.all([count(a, 2), count(b, 2)]);
    await Promise.all([pose(a, "idle"), pose(b, "idle")]);
    assert.equal(await peer(a).textContent(), "Demo B");
    assert.equal(await peer(b).textContent(), "Demo A");
    await a.click("#presence");
    const list = a.locator("#presence-list");
    await list.waitFor();
    assert.equal(await list.locator(".online").count(), 2);
    assert.equal(await list.locator('[data-peer="demo-a"] span').textContent(), "Demo A (Anda)");
    for (const [width, height] of [[1280, 800], [384, 714], [320, 568], [714, 384]]) {
      await a.setViewportSize({ width, height });
      const rect = await list.boundingBox();
      assert(rect.x >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height);
      const chip = await a.locator("#presence").boundingBox();
      const floor = await a.locator(".floor").boundingBox();
      assert(floor.x + floor.width < chip.x && chip.y + chip.height <= rect.y, "Tombol atau panel bertumpuk");
      if (process.env.SIREJA_SCREEN_DIR)
        await a.screenshot({ path: join(process.env.SIREJA_SCREEN_DIR, "presence-" + width + ".png") });
    }
    await a.keyboard.press("Escape");
    await a.setViewportSize({ width: 1280, height: 800 });
    const startA = positions("b").at(-1);
    const startB = positions("a").at(-1);
    assert.equal(startA.peer, "demo-a");
    assert.equal(startB.peer, "demo-b");
    assert.notEqual(startA.x, startB.x);
    const before = await peer(b).boundingBox();
    await a.keyboard.down("Shift");
    await a.keyboard.down("ArrowUp");
    await pose(b, "walk");
    await a.keyboard.up("ArrowUp");
    await a.keyboard.up("Shift");
    await pose(b, "idle");
    assert((await peer(b).boundingBox()).y < before.y);
    assert(positions("b").at(-1).y < startA.y);
    assert.deepEqual(positions("a"), [startB], "A stationary window should not stream positions");
    await b.keyboard.down("ArrowDown");
    await pose(a, "run");
    await b.keyboard.up("ArrowDown");
    await pose(a, "idle");
    assert(positions("a").at(-1).y > startB.y);
    if (process.env.SIREJA_SCREEN_DIR)
      await a.screenshot({ path: join(process.env.SIREJA_SCREEN_DIR, "gerak-6d.png") });
    await b.click('[data-floor="2"]');
    for (const page of [a, b]) await peer(page).waitFor({ state: "hidden" });
    assert.match(await a.textContent('[data-peer="demo-b"] small'), /Lt\. 2/);
    await a.click('[data-floor="2"]');
    await Promise.all([pose(a, "idle"), pose(b, "idle")]);
    await a.click('[data-floor="1"]');
    await b.click('[data-floor="1"]');
    await Promise.all([pose(a, "idle"), pose(b, "idle")]);
    for (const page of [a, b]) {
      await page.click("#search");
      await page.fill("#query", "ipds-6");
      await page.locator('[data-desk="ipds-6"]').click();
      await page.locator('#book[data-action="reserve"]').waitFor();
    }
    await a.click("#book");
    await b.locator("#availability.busy").waitFor({ timeout: 4000 });
    assert.equal(await b.textContent("#occupant"), "Demo A");
    await pose(b, "sit");
    assert.equal(positions("b").at(-1).seat, "desk");
    assert.equal(await peer(b).count(), 1);
    await a.locator("#my-desk").click();
    await a.locator('#book[data-action="cancel"]').click();
    await a.click("#release");
    await b.locator("#availability.free").waitFor({ timeout: 4000 });
    await pose(b, "idle");
    assert.deepEqual(changes().map(([actor]) => actor).sort(), ["a", "a", "b", "b"]);
    await a.click("#search");
    await a.fill("#query", "ipds-6");
    await a.locator('[data-desk="ipds-6"]').click();
    // Invalid commands close the connection. A should see B leave, then rejoin.
    await b.evaluate(() => window.testSocket.send("invalid"));
    await b.locator("#mode-badge").filter({ hasText: "Berkala" }).waitFor().catch(async error => {
      console.log(await b.textContent("#mode-badge"), await b.evaluate(() => window.testSocket.readyState), errors);
      throw error;
    });
    await count(a, 1);
    assert.equal(await peer(a).isVisible(), false);
    await a.click("#book");
    await b.locator("#mode-badge").filter({ hasText: "Live" }).waitFor();
    await Promise.all([count(a, 2), count(b, 2)]);
    await peer(b).waitFor();
    await peer(a).waitFor();
    await b.locator("#availability.busy").waitFor({ timeout: 4000 });
    assert.equal(changes().filter(([actor]) => actor === "b").length, 2);
    await a.click("#account");
    await a.click("#logout");
    await count(b, 1);
    await peer(b).waitFor({ state: "hidden" });
    assert.equal(await a.locator("#presence").isVisible(), false);
    assert.equal(await b.textContent("#occupant"), "Demo A");
    await b.keyboard.press("Escape");
    await b.click("#presence");
    await b.locator('[data-peer="demo-a"] small').filter({ hasText: "Tidak hadir" }).waitFor();
    await a.click("#account");
    await a.click("#sign-in");
    await count(b, 2);
    await a.close();
    await count(b, 1);
    assert.equal(await peer(b).isVisible(), false);
    for (const msg of [...positions("a"), ...positions("b")])
      assert.deepEqual(Object.keys(msg).sort(), ["floor", "peer", "row", "seat", "type", "x", "y"]);
    assert.deepEqual(writes.map(change => change.action), ["reserve", "cancel", "reserve"]);
    for (const change of writes) assert.deepEqual(Object.keys(change).sort(), ["action", "actor", "day", "deskId"]);
    assert.deepEqual(errors, []);
  } finally {
    server.close();
    await browser.close();
  }
}
