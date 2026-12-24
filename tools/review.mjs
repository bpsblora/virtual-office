import assert from "node:assert/strict";
import { resolve } from "node:path";

// Runs only on the local, intercepted demo inside the disposable Chrome profile.
export async function review(page, steps, folder) {
  const click = id => page.locator(id).click({ timeout: 6000 });
  const shot = name => page.screenshot({ path: resolve(folder, name + ".png") });
  await click("#more");
  await click("#admin-open");
  const option = await page.locator("#ed-list option").filter({ hasText: /^TEKNIS-1 ·/ }).getAttribute("value");
  await page.selectOption("#ed-list", option);
  for (const key of ["pc", "monitor"]) await click('#ed-tools [data-tool="' + key + '"]');
  await click("#ed-save");
  await page.locator("#layout-editor").waitFor({ state: "hidden", timeout: 30000 });
  steps.push("layout saved");
  await click('[data-floor="1"]');
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => [...document.fonts].some(f => f.family.includes("Pixelify") && f.status === "loaded")));
  await shot("office");
  await click("#my-desk");
  for (const key of ["PC", "Monitor"]) await page.getByRole("button", { name: key, exact: true }).click();
  assert.equal(await page.locator("#results [data-desk]").count(), 1);
  await click('[data-desk="teknis-1"]');
  assert.deepEqual(await page.locator("#desk-tools span").allTextContents(), ["PC", "Monitor"]);
  await shot("card");
  steps.push("facilities");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 780 });
    const overflow = await page.evaluate(() => ["header", "#detail", "#detail .actions"].filter(s => {
      const node = document.querySelector(s);
      return node.scrollWidth > node.clientWidth + 1;
    }));
    if (width === 390) await shot("mobile");
    assert.deepEqual(overflow, [], "horizontal overflow " + width + ": " + overflow.join());
  }
  steps.push("small screens");
  await page.setViewportSize({ width: 1280, height: 720 });
  await click("#book");
  await page.getByText("Tiba di TEKNIS-1", { exact: true }).waitFor({ timeout: 45000 });
  await shot("arrival");
  await click("#my-desk");
  await click("#book");
  await click("#release");
  await page.getByText(/25 dari 29 tersedia/).first().waitFor();
  steps.push("book, arrive, cancel");
}
