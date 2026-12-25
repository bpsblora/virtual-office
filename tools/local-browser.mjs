// Optional browser check. Intercept every request, including the local version of the API.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const origin = "http://127.0.0.1:43117";

export async function withLocalBrowser(backend, inspect, { siteDir, ...options } = {}) {
  const errors = [];
  // Exercise an extracted Pages build at its project path with its actual config.
  const prefix = siteDir ? "/virtual-office/" : "/";
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-background-networking"] });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 }, ...options, serviceWorkers: "block",
      permissions: ["geolocation"], geolocation: { latitude: 0, longitude: 0 },
    });
    page.setDefaultTimeout(10000);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (backend && url.origin === origin && url.pathname === "/api") {
        return route.fulfill({ json: backend.request(req.method(), req.postData()) });
      }
      const name = url.pathname.slice(prefix.length) || "index.html";
      if (url.origin !== origin || !url.pathname.startsWith(prefix) ||
          req.method() !== "GET" || !/^[a-z0-9_-][a-z0-9_./-]*$/i.test(name) || name.includes("..")) {
        errors.push("Permintaan di luar simulasi diblokir.");
        return route.abort();
      }
      if (!siteDir && name === "js/network/config.js") {
        return route.fulfill({ contentType: "text/javascript", body: 'export const ENDPOINT = "/api";' });
      }
      return route.fulfill({ path: resolve(siteDir || ".", name) });
    });
    const click = (id) => page.locator("#" + id).click();
    await inspect({ page, click, origin, prefix });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
