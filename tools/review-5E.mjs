// Run against the unpacked demo ZIP, without replacing its configuration.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { withLocalBrowser } from "./local-browser.mjs";

const siteDir = process.argv[2];
assert(siteDir, "Masukkan direktori hasil ekstraksi ZIP simulasi.");
const read = name => readFileSync(resolve(siteDir, name), "utf8");
assert.equal(read(".nojekyll"), "");
assert.equal(read("js/network/config.js").trim(), "export const ENDPOINT = null;");

await withLocalBrowser(null, async ({ page, click, origin, prefix }) => {
  const base = origin + prefix;
  const ready = () => page.getByText(/14 dari 17 tersedia/).first().waitFor();
  await page.goto(base);
  await ready();
  await page.locator("#mode-badge").waitFor();
  await click("account");
  assert.equal(await page.locator("#token").isVisible(), false);
  assert.equal(await page.locator("#demo-link").count(), 0);
  await click("sign-in");
  assert.equal(await page.locator("#presence").isVisible(), false);
  assert.equal(await page.locator("#pins .peer").count(), 0);
  await click("search");
  await page.fill("#query", "ipds-6");
  await page.locator('[data-desk="ipds-6"]').click();
  await click("book");
  await page.getByText(/13 dari 17 tersedia/).first().waitFor();
  await click("my-desk");
  await click("book");
  await click("release");
  await ready();
  await click("more");
  await click("admin-open");
  await click("ed-test");
  await page.getByText(/Jalur ke semua meja/).waitFor({ timeout: 30000 });
  for (const suffix of ["aset.html", "karakter.html", "?demo&karakter=wanita", "?server", "?demo&sync=a"]) {
    await page.goto(base + suffix);
    if (suffix.startsWith("?")) {
      await ready();
      await page.locator("#mode-badge").waitFor();
      assert.equal(await page.locator("#presence").isVisible(), false);
      assert.equal(await page.locator("#pins .peer").count(), 0);
    } else {
      await page.waitForLoadState("networkidle");
    }
  }
}, { siteDir });
console.log("Paket Pages lulus untuk jalur proyek, simulasi, reservasi, pembatalan, editor dan galeri.");
