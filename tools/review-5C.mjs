import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withLocalBrowser } from "./local-browser.mjs";
import { localGas } from "./local-gas.mjs";

const properties = { SIREJA_ADMIN_USERNAME: "pengelola", SIREJA_ADMIN_PASSWORD: "contoh-lokal" };
const backend = localGas(readFileSync(process.argv[2] ?? "../backend/fase-5C/Code.gs", "utf8"), { properties });
await withLocalBrowser(backend, async ({ page, click, origin }) => {
  const admin = "sireja.v2.admin.until", employee = "sireja.v2.session";
  const stored = (key) => page.evaluate((k) => sessionStorage.getItem(k), key);
  const editor = page.locator("#layout-editor");
  const open = async () => {
    await click("more");
    await click("admin-open");
  };
  const submit = async (password) => {
    await page.fill("#admin-name", properties.SIREJA_ADMIN_USERNAME);
    await page.fill("#admin-password", password);
    await page.locator('#admin-form [type="submit"]').click();
  };
  await page.clock.install();
  await page.goto(origin);
  await page.getByText(/17 dari 17 tersedia/).first().waitFor();
  await click("account");
  await page.fill("#token", "contoh-a");
  await click("sign-in");
  await page.locator("#account span").filter({ hasText: "Profil" }).waitFor();
  const session = await stored(employee);
  assert(session);

  // A geolocation outside the simulated office must not create a row.
  await page.context().setGeolocation({ latitude: 0.001, longitude: 0 });
  await click("search");
  await page.fill("#query", "ipds-6");
  await page.locator('[data-desk="ipds-6"]').click();
  await click("book");
  await page.locator("#book-error").filter({ hasText: /luar jangkauan/ }).waitFor();
  assert.equal(backend.tables.reservasi.length, 1);
  await page.keyboard.press("Escape");
  await open();
  await submit("contoh-a");
  await page.locator("#admin-error").filter({ hasText: /salah/ }).waitFor();
  assert(!await editor.isVisible());
  assert.equal(await stored(admin), null);
  await submit(properties.SIREJA_ADMIN_PASSWORD);
  await editor.waitFor();
  assert.equal(await stored(employee), session);
  assert.equal(await page.inputValue("#admin-password"), "");
  assert(!await page.evaluate((p) => JSON.stringify([localStorage, sessionStorage]).includes(p),
    properties.SIREJA_ADMIN_PASSWORD));
  await click("ed-logout");
  assert.equal(await stored(admin), null);
  assert.equal(await stored(employee), session);
  await open();
  await submit(properties.SIREJA_ADMIN_PASSWORD);
  await editor.waitFor();
  const deadline = await stored(admin);
  assert(Number(deadline) > 0);
  await click("ed-close");
  await page.reload();
  await page.locator("#account span").filter({ hasText: "Profil" }).waitFor();
  assert.equal(await stored(employee), session);
  await open();
  await editor.waitFor();
  assert.equal(await stored(admin), deadline);
  await page.clock.fastForward(8 * 60 * 60 * 1000 + 1000);
  await editor.waitFor({ state: "hidden" });
  assert.equal(await stored(admin), null);
  assert.equal(await stored(employee), null);
  await open();
  await page.locator("#admin-login").waitFor();
  assert(!await editor.isVisible());
  assert.equal(backend.tables.reservasi.length, 1);
  console.log("Chrome lokal lulus. Lokasi di luar radius, pemisahan akses, pemulihan dan kedaluwarsa dua sesi.");
});
