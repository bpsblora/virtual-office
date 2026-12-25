// Online acceptance check for the approved, demo-only Pages release.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = "https://bpsblora.github.io/virtual-office/";
const release = "28f68d0e1e16f8e2a4b96887e17ae01f3b58fa66";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const files = new Map(git("ls-tree", "-r", release).trim().split("\n").map(line => {
  const [mode, type, id, path] = line.split(/\s+/);
  assert.equal(mode, "100644");
  assert.equal(type, "blob");
  return [path, id];
}));
files.delete(".nojekyll");
assert.equal(files.size, 148);
assert.equal(git("show", release + ":js/network/config.js").trim(), "export const ENDPOINT = null;");
const checked = new Set();
const problems = [];
function verify(name, response, data) {
  assert.equal(response.status(), 200, name + " HTTP " + response.status());
  const id = createHash("sha1").update("blob " + data.length + "\0").update(data).digest("hex");
  assert.equal(id, files.get(name), name + " berbeda dari rilis");
  checked.add(name);
}

async function review(browser, mobile) {
  const context = await browser.newContext({
    serviceWorkers: "block", permissions: [], isMobile: mobile, hasTouch: mobile,
    viewport: mobile ? { width: 384, height: 714 } : { width: 1366, height: 768 },
  });
  // Pass through only the published GETs. Verify bytes before executing any module.
  await context.route("**/*", async route => {
    try {
      const req = route.request();
      const url = new URL(req.url());
      const name = url.pathname.slice(new URL(root).pathname.length) || "index.html";
      assert(req.method() === "GET" && url.href.startsWith(root) && files.has(name));
      assert(["", "?server", "?demo&karakter=wanita"].includes(url.search));
      const response = await route.fetch({ maxRedirects: 0, timeout: 30000 });
      verify(name, response, await response.body());
      await route.fulfill({ response });
    } catch (error) {
      problems.push(error.message);
      console.error(error.message);
      await route.abort();
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(35000);
  page.on("pageerror", error => problems.push(error.message));
  const press = selector => mobile ? page.tap(selector) : page.click(selector);
  const count = text => page.locator("#count").filter({ hasText: text }).waitFor();
  const ready = async () => {
    await count("14 dari 17 tersedia");
    await page.locator("#mode-badge").waitFor();
    await page.locator("#stage canvas").waitFor();
    assert.equal(await page.locator("#demo-link").count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  };
  const login = async () => {
    await press("#account");
    assert.equal(await page.isVisible("#token"), false);
    await press("#sign-in");
    await page.locator("#login").waitFor({ state: "hidden" });
  };
  const activity = async () => {
    await press("#account");
    await page.getByRole("tab", { name: "Aktivitas" }).click();
  };
  await page.goto(root + (mobile ? "?server" : ""));
  await ready();
  await login();
  const desk = mobile ? "teknis-7" : "ipds-6";
  await press("#search");
  await page.fill("#query", desk);
  await press('[data-desk="' + desk + '"]');
  await press("#book");
  if (mobile) {
    await page.setViewportSize({ width: 714, height: 384 });
    await count("26 dari 31 tersedia");
    await page.setViewportSize({ width: 384, height: 714 });
    await press("#my-desk");
    await press("#book");
    await press("#release");
    await count("27 dari 31 tersedia");
  } else {
    await count("13 dari 17 tersedia");
    await activity();
    await page.selectOption("#office-status", "Fokus Kerja");
    await page.fill("#desk-note", "Uji simulasi 5F");
    await press("#pf-save");
    await page.locator("#pf-save").waitFor({ state: "hidden" });
    await page.reload();
    await ready();
    await login();
    await activity();
    assert.equal(await page.inputValue("#office-status"), "Fokus Kerja");
    assert.equal(await page.inputValue("#desk-note"), "");
    await press("#pf-cancel");
    await press("#more");
    await press("#admin-open");
    await press("#ed-test");
    await page.getByText(/Jalur ke semua meja/).waitFor();
    for (const path of ["aset.html", "karakter.html", "?demo&karakter=wanita"]) {
      await page.goto(root + path);
      await page.waitForLoadState("networkidle");
    }
    await ready();
  }
  console.log(mobile ? "Emulasi HP lulus" : "Desktop lulus", checked.size);
  await context.close();
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  console.log("Chrome", browser.version());
  await review(browser, false);
  await review(browser, true);
  assert.deepEqual(problems, []);
  const rest = [...files.keys()].filter(name => !checked.has(name));
  const client = await browser.newContext();
  for (const name of rest) {
    const response = await client.request.get(root + name, { maxRedirects: 0 });
    verify(name, response, await response.body());
  }
  assert.equal(checked.size, files.size);
  console.log(checked.size, "berkas cocok dengan", release);
} finally {
  await browser.close();
}
