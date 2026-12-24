import assert from "node:assert/strict";
import { withLocalBrowser } from "./local-browser.mjs";

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
await withLocalBrowser(null, async ({ page, origin }) => {
  const cdp = await page.context().newCDPSession(page);
  console.log("Chrome", page.context().browser().version());
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector("#load")?.hidden) return;
      observer.disconnect();
      window.readyMs = Math.round(performance.now());
    });
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  });
  for (const [width, height] of [[390, 844], [1366, 768]]) {
    await page.setViewportSize({ width, height });
    const loads = [];
    for (let i = 0; i < 3; i++) {
      await page.goto(origin + "/?demo");
      await page.waitForFunction(() => window.readyMs > 0);
      loads.push(await page.evaluate(() => window.readyMs));
    }
    await page.getByText(/14 dari 17 tersedia/).first().waitFor();
    await page.evaluate(async () => {
      const { OfficeUI } = await import(location.origin + "/js/ui.js");
      const track = OfficeUI.prototype.track;
      window.tracks = 0;
      OfficeUI.prototype.track = function (view) {
        window.tracks++;
        return track.call(this, view);
      };
    });
    const sample = () => page.evaluate(() => new Promise(resolve => {
      const frames = [];
      window.tracks = 0;
      function count(now) {
        frames.push(now);
        const duration = now - frames[0];
        if (duration < 2000) return requestAnimationFrame(count);
        const times = frames.slice(1).map((t, i) => t - frames[i]).sort((a, b) => a - b);
        resolve({ fps: Math.round(times.length * 10000 / duration) / 10,
          p95ms: Math.round(times[Math.floor(times.length * 0.95)] * 10) / 10, labels: window.tracks });
      }
      requestAnimationFrame(count);
    }));
    const idle = await sample();
    await page.keyboard.down("ArrowUp");
    const walking = await sample();
    await page.keyboard.up("ArrowUp");
    const heap = async () => {
      await cdp.send("HeapProfiler.collectGarbage");
      const { usedSize } = await cdp.send("Runtime.getHeapUsage");
      return Math.round(usedSize / 104857.6) / 10;
    };
    const before = await heap();
    const switches = [];
    for (const floor of [2, 1, 2, 1, 2, 1]) {
      const elapsed = await page.evaluate(async n => {
        const start = performance.now();
        document.querySelector('[data-floor="' + n + '"]').click();
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
        return Math.round(performance.now() - start);
      }, floor);
      await page.getByText(floor === 1 ? /14 dari 17 tersedia/ : /27 dari 31 tersedia/).first().waitFor();
      switches.push(elapsed);
    }
    const after = await heap();
    assert(idle.fps > 0 && walking.fps > 0 && walking.labels > 0);
    assert(idle.labels < walking.labels, "Label terus dihitung ulang saat diam");
    console.log(JSON.stringify({ width, height, loads, readyMs: median(loads), idle, walking,
      switchMs: median(switches), heapMiB: [before, after] }));
  }
});
