// Optional browser check. Intercept every request, including the local version of the API.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { localGas } from "./local-gas.mjs";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const backend = localGas(readFileSync(process.argv[2] ?? "../backend/fase-5B.1/Code.gs", "utf8"));
const origin = "http://127.0.0.1:43117";
const errors = [];
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-background-networking"] });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 }, serviceWorkers: "block",
    permissions: ["geolocation"], geolocation: { latitude: 0, longitude: 0 },
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && url.pathname === "/api") {
      return route.fulfill({ json: backend.request(req.method(), req.postData()) });
    }
    const name = url.pathname.slice(1) || "index.html";
    if (url.origin !== origin || req.method() !== "GET" || !/^[a-z0-9_./-]+$/i.test(name) || name.includes("..")) {
      errors.push("Permintaan di luar simulasi diblokir.");
      return route.abort();
    }
    if (name === "js/network/config.js") {
      return route.fulfill({ contentType: "text/javascript", body: 'export const ENDPOINT = "/api";' });
    }
    return route.fulfill({ path: resolve(name) });
  });
  const click = (id) => page.locator("#" + id).click();
  const activity = async () => {
    await click("account");
    await page.getByRole("tab", { name: "Aktivitas" }).click();
  };
  const available = () => page.getByText(/17 dari 17 tersedia/).first().waitFor();
  const mine = () => page.locator("#res-title").filter({ hasText: "IPDS-6" }).waitFor();
  await page.goto(origin);
  await available();
  await click("account");
  await page.fill("#token", "token-salah");
  await click("sign-in");
  await page.locator("#login-error").filter({ hasText: /token/i }).waitFor();
  await page.fill("#token", "contoh-a");
  await click("sign-in");
  await page.locator("#account span").filter({ hasText: "Profil" }).waitFor();
  await click("search");
  await page.fill("#query", "ipds-6");
  await page.locator('[data-desk="ipds-6"]').click();
  await click("book");
  await mine();
  assert.equal(backend.tables.reservasi[1][4], "aktif");
  await activity();
  await page.selectOption("#office-status", "Fokus Kerja");
  await page.fill("#desk-note", "Uji lokal");
  await click("pf-save");
  await page.locator("#pf-save").waitFor({ state: "hidden" });
  await page.reload();
  await mine();
  await activity();
  assert.equal(await page.inputValue("#office-status"), "Fokus Kerja");
  assert.equal(await page.inputValue("#desk-note"), "Uji lokal");
  await click("logout");
  await page.reload();
  const openDesk = async () => {
    await click("search");
    await page.fill("#query", "ipds-6");
    await page.locator('[data-desk="ipds-6"]').click();
    await page.locator("#detail").waitFor();
  };
  const signIn = async (token) => {
    await click("account");
    await page.fill("#token", token);
    await click("sign-in");
    await page.locator("#account span").filter({ hasText: "Profil" }).waitFor();
  };
  await page.getByText(/16 dari 17 tersedia/).first().waitFor();
  await openDesk();
  assert.equal(await page.textContent("#occupant-note"), "");
  await page.keyboard.press("Escape");
  await signIn("contoh-b");
  await openDesk();
  await page.locator("#occupant-note").filter({ hasText: "Uji lokal" }).waitFor();
  await page.keyboard.press("Escape");
  await click("account");
  await click("logout");
  assert.equal(await page.textContent("#occupant-note"), "");
  assert.equal(await page.inputValue("#desk-note"), "");
  await signIn("contoh-a");
  await mine();
  await click("my-desk");
  await click("book");
  await click("keep");
  assert.equal(backend.tables.reservasi[1][4], "aktif");
  await click("book");
  await click("release");
  await available();
  assert.equal(backend.tables.reservasi.length, 2);
  assert.equal(backend.tables.reservasi[1][4], "batal");
  await click("account");
  await click("logout");
  await page.locator("#account span").filter({ hasText: "Masuk" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Chrome lokal lulus. Login, IPDS-6, simpan profil, muat ulang, tetap pesan, batalkan dan keluar.");
} finally {
  await browser.close();
}
