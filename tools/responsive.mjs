import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { withLocalBrowser } from "./local-browser.mjs";

const sizes = [[320, 568], [360, 640], [384, 714], [390, 844], [430, 932], [568, 320], [667, 375],
  [714, 384], [844, 390], [932, 430], [768, 1024], [1024, 768], [1366, 768]];
const folder = process.argv[2];
if (folder) mkdirSync(folder, { recursive: true });
const failures = [];
await withLocalBrowser(null, async ({ page, origin, click }) => {
  await page.goto(origin + "/?demo");
  await page.getByText(/14 dari 17 tersedia/).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  async function inspect(view, selectors, controls = []) {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      const issues = await page.evaluate(({ view, selectors, controls }) => {
        const found = [];
        const rects = [];
        const bounds = s => document.querySelector(s).getBoundingClientRect();
        if (view === "editor" && (innerHeight <= 520 || innerWidth <= 680)) {
          const map = bounds("#ed-map");
          for (const bar of [".ed-zoom", ".ed-history"]) {
            if (bounds(bar).bottom > map.top + 1) found.push(bar + " covers map");
          }
          if (bounds("#ed-y").bottom > bounds("#ed-panel").bottom + 1)
            found.push("coordinate clipped");
        }
        if (view === "signed" && innerWidth <= 560) {
          const toast = document.querySelector("#toast");
          toast.hidden = false;
          toast.textContent = "Selamat datang, Pengguna demo";
          if (bounds("#toast").right > bounds(".camera-tools").left) found.push("toast overlaps camera");
        }
        for (const selector of selectors) {
          const el = document.querySelector(selector);
          if (!el) throw Error(selector);
          if (!el.getClientRects().length) continue;
          const r = el.getBoundingClientRect();
          if (el.scrollWidth > el.clientWidth + 2) found.push(selector + " overflow " + (el.scrollWidth - el.clientWidth));
          const scrolls = el.closest("#ed-panel") && el.id !== "ed-panel";
          if (r.x < -1 || r.right > innerWidth + 1 || (!scrolls && (r.y < -1 || r.bottom > innerHeight + 1)))
            found.push(selector + " outside");
        }
        for (const selector of controls) {
          const el = document.querySelector(selector);
          if (!el?.getClientRects().length) continue;
          const r = el.getBoundingClientRect();
          if (!el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
            found.push(selector + " blocked");
          for (const [s, q] of rects)
            if (r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)
              found.push(selector + " overlaps " + s);
          rects.push([selector, r]);
        }
        return found;
      }, { view, selectors, controls });
      if (issues.length) failures.push([view, width, height, issues]);
      if (folder && [320, 390, 568, 844].includes(width))
        await page.screenshot({ path: resolve(folder, view + "-" + width + ".png") });
      if (view === "editor") {
        // The settings panel scrolls independently of the map.
        await page.locator("#ed-y").tap({ trial: true });
        await page.locator("#ed-panel").evaluate(panel => { panel.scrollTop = 0; });
      }
    }
  }
  await inspect("office", ["header", ".floor", "#reservation-bar", ".camera-tools", "#joy"],
    ["#joy", "#follow", "#overview", "#plus", "#minus", "#count", "#my-desk", "#account", "#more", "#search"]);
  await click("account");
  await inspect("login", ["#login", "#login-form"]);
  await click("sign-in");
  await page.locator("#login").waitFor({ state: "hidden" });
  await inspect("signed", ["header", "#reservation-bar"], ["#account", "#more", "#search", "#my-desk"]);
  await click("account");
  await inspect("profile", ["#mk", ".pf-heading", ".pf-footer", ".pf-content", ".pf-preview", "#profile-panel"],
    ["#pf-save", "#pf-cancel", "#logout"]);
  await click("pf-cancel");
  await click("search");
  await inspect("finder", ["#finder", "#results", ".filters"], ["#query"]);
  await page.fill("#query", "pengolahan-1");
  await page.locator('[data-desk="pengolahan-1"]').click();
  await inspect("detail", ["#detail", "#detail .actions", ".desk-heading"]);
  await page.keyboard.press("Escape");
  await click("more");
  await click("admin-open");
  await page.selectOption("#ed-list", { label: "IPDS-6 · IPDS" });
  await inspect("editor", ["#layout-editor", ".ed-top", ".ed-bottom", "#ed-panel", "#ed-stage", "#ed-controls"],
    ["#ed-test", "#ed-save", "#ed-first", "#ed-second", "#ed-close"]);
}, { hasTouch: true, isMobile: true });
console.log(sizes.length + " sizes, 7 views", JSON.stringify(failures));
assert.equal(failures.length, 0);
