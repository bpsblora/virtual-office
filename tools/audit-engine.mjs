// Standalone comparison. Dependencies live outside the project. No real network or employee data.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { review } from "./review.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const lab = resolve(process.argv[2], "node_modules");
const { chromium } = createRequire(import.meta.url)(resolve(lab, "playwright-core"));
const chrome = await chromium.launch({ channel: "chrome", headless: true });
const origin = "http://127.0.0.1:43117";
const grid = resolve(lab, "grid-engine/dist/GridEngine.min.js");
const engines = [
  resolve(root, "vendor/phaser.min.js"),
  resolve(lab, "phaser/dist/phaser.min.js"),
  resolve(lab, "phaser-latest/dist/phaser.min.js"),
];
console.log("Chrome", chrome.version(), "Grid Engine bytes", statSync(grid).size);
try {
  const reviewOnly = process.argv.includes("--review");
  for (const engine of reviewOnly ? engines.slice(0, 1) : engines) {
    const page = await chrome.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
    const errors = new Set();
    page.on("pageerror", e => errors.add(e.message));
    page.on("console", m => { if (m.type() === "error") errors.add(m.text().slice(0, 200)); });
    await page.route("**/*", async req => {
      const url = new URL(req.request().url());
      if (url.origin !== origin || req.request().method() !== "GET") {
        errors.add("Blocked " + url.origin);
        return req.abort();
      }
      const name = url.pathname.slice(1) || "index.html";
      if (!/^[a-z0-9_./-]+$/i.test(name) || name.includes("..")) return req.abort();
      const path = name === "vendor/phaser.min.js" ? engine :
        name === "grid.js" ? grid : resolve(root, name);
      await req.fulfill({ path });
    });
    const result = { bytes: statSync(engine).size, steps: [] };
    try {
      await page.goto(origin + "/?demo");
      result.version = await page.evaluate(() => window.Phaser?.VERSION);
      const click = selector => page.locator(selector).click({ timeout: 4000 });
      await page.locator("#stage canvas").waitFor({ timeout: 5000 });
      await page.getByText(/13 dari 16 tersedia/).first().waitFor({ timeout: 4500 });
      result.steps.push("floor1");
      await click("[data-floor='2']");
      await page.getByText(/25 dari 29 tersedia/).first().waitFor({ timeout: 3000 });
      result.steps.push("floor2");
      await click("#account");
      await click("#sign-in");
      await click("#account");
      await page.getByRole("tab", { name: "Seragam" }).click({ timeout: 3000 });
      await click("#pf-cancel");
      result.steps.push("profile");
      await click("#more");
      await click("#admin-open");
      await click("#ed-test");
      await page.getByText(/Jalur ke semua meja/).waitFor({ timeout: 30000 });
      await click("#ed-close");
      result.steps.push("worker");
      if (reviewOnly) await review(page, result.steps, resolve(lab, ".."));
    } catch (e) { errors.add(e.message.slice(0, 210)); }
    if (engine !== engines[0]) {
      try {
        await page.addScriptTag({ url: origin + "/grid.js" });
        // Exercise the real Phaser scene plugin separately from the office.
        result.plugin = await page.evaluate(async () => {
          const probe = await Promise.race([
            new Promise((done) => {
              new Phaser.Game({
                type: Phaser.CANVAS, width: 64, height: 64, audio: { noAudio: true }, banner: false,
                plugins: { scene: [{ key: "gridEngine", plugin: window.GridEngine, mapping: "gridEngine" }] },
                scene: { create() {
                  try {
                    this.textures.createCanvas("testTile", 32, 32);
                    const map = this.make.tilemap({ data: [[0,0],[0,0]], tileWidth: 32, tileHeight: 32 });
                    map.createLayer(0, map.addTilesetImage("testTile", "testTile", 32, 32));
                    this.gridEngine.create(map, { characters: [{ id: "test", startPosition: { x: 0, y: 0 } }] });
                    const path = this.gridEngine.findShortestPath({ position: { x: 0, y: 0 } }, { position: { x: 1, y: 1 } });
                    done(path.path.length === 3 ? "ok" : JSON.stringify(path));
                  } catch (e) { done(e.message); }
                  this.game.destroy(true);
                } },
              });
            }),
            new Promise(done => setTimeout(() => done("timeout"), 3500)),
          ]);
          return probe;
        });
        if (engine === engines[1]) result.navigation = await page.evaluate(benchmark);
      } catch (e) { errors.add(e.message.slice(0, 350)); }
    }
    console.log(JSON.stringify({ ...result, errors: [...errors].slice(0, 6) }, null, 2));
    if (errors.size || (result.plugin && result.plugin !== "ok")) process.exitCode = 1;
    await page.close();
  }
} finally { await chrome.close(); }

// Same 184 origin/goal pairs as tests/routes.mjs. Compare unmodified production
// routing against one simple projection, not all possible Grid Engine adapters.
async function benchmark() {
  const { GridEngineHeadless, ArrayTilemap } = window.GridEngineImports;
  const { createPlan, route, lineClear } = await import(location.origin + "/js/systems/plan.js");
  const json = name => fetch("/maps/" + name + ".json").then(r => r.json());
  const colliders = await json("colliders");
  const report = [];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  for (const floor of [1, 2]) {
    const map = createPlan(await json("lantai" + floor), floor, colliders);
    const stairs = { x: map.stair.x, y: map.stair.y + 24 };
    const pairs = [[map.start, stairs], [map.arrival, stairs]];
    for (const d of map.desks) {
      const x = d.seat.x + Math.sign(d.seat.x - d.x) * 36;
      const y = d.seat.y + Math.sign(d.seat.y - d.y) * 36;
      pairs.push([map.start, d.seat], [map.arrival, d.seat], [d.seat, stairs], [map.arrival, { x, y }, 68]);
    }
    for (const step of [0, 32, 12]) {
      const t0 = performance.now();
      const point = ({ x, y }) => ({ x: x * step, y: y * step });
      let find = (a, b, t) => route(map, a, b, t);
      if (step) {
        const ge = new GridEngineHeadless();
        const data = Array.from({ length: Math.ceil(map.height / step) }, (_, y) =>
          Array.from({ length: Math.ceil(map.width / step) }, (_, x) => +!map.clear(x * step, y * step)));
        ge.create(new ArrayTilemap({ floor: { data } }), { characters: [] });
        // Pick the nearest free grid point with a clear connector where required.
        const snap = (p, radius, exact) => {
          let best, min = radius + 1e-6;
          for (let y = Math.ceil((p.y - radius) / step); y <= (p.y + radius) / step; y++)
            for (let x = Math.ceil((p.x - radius) / step); x <= (p.x + radius) / step; x++) {
              if (data[y]?.[x] !== 0) continue;
              const q = point({ x, y }), d = distance(p, q);
              if (d < min && (!exact || lineClear(map, p, q))) {
                min = d;
                best = { position: { x, y } };
              }
            }
          return best;
        };
        find = (a, b, tolerance) => {
          const from = snap(a, step, true), to = snap(b, tolerance || step, !tolerance);
          if (!from || !to) return null;
          const { path } = ge.findShortestPath(from, to, { shortestPathAlgorithm: "A_STAR" });
          if (!path.length) return null;
          const pts = path.map(p => point(p.position));
          if (!tolerance) pts.push(b);
          // Apply the same visibility shortcut as SIREJA. Retain unsafe edges
          // for the independent collision check, never teleport past a wall.
          const waypoints = [];
          let anchor = a;
          for (let i = 0; i < pts.length; i++) {
            while (i + 1 < pts.length && lineClear(map, anchor, pts[i+1])) i++;
            anchor = pts[i];
            waypoints.push(anchor);
          }
          return waypoints;
        };
      }
      const stats = { floor, method: step || "SIREJA", setupMs: Math.round(performance.now()-t0),
        cases: pairs.length, missing: 0, blocked: 0, missedGoal: 0, passed: 0, length: 0 };
      const times = [];
      for (const [a, b, tolerance] of pairs) {
        const start = performance.now();
        const path = find(a, b, tolerance);
        times.push(performance.now() - start);
        if (!path?.length) stats.missing++;
        else if (path.some((p, i) => !lineClear(map, path[i-1] || a, p))) stats.blocked++;
        else if (distance(path.at(-1), b) > (tolerance || 0.01)) stats.missedGoal++;
        else {
          stats.passed++;
          path.forEach((p,i) => stats.length += distance(path[i-1] || a, p));
        }
      }
      times.sort((a,b) => a-b);
      stats.length = Math.round(stats.length);
      stats.medianMs = +times[Math.floor(times.length / 2)].toFixed(2);
      stats.p95Ms = +times[Math.ceil(times.length * .95) - 1].toFixed(2);
      report.push(stats);
    }
  }
  return report;
}
