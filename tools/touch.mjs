import assert from "node:assert/strict";
import { withLocalBrowser } from "./local-browser.mjs";

await withLocalBrowser(null, async ({ page, origin }) => {
  const cdp = await page.context().newCDPSession(page);
  const tap = selector => page.locator(selector).tap();
  const touch = (type, ...points) => cdp.send("Input.dispatchTouchEvent", {
    type: "touch" + type,
    touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  });
  await page.goto(origin + "/?demo");
  await page.getByText(/14 dari 17 tersedia/).first().waitFor();
  await page.evaluate(async () => {
    const { OfficeScene } = await import(location.origin + "/js/scenes/OfficeScene.js");
    const update = OfficeScene.prototype.updateView;
    OfficeScene.prototype.updateView = function (t) {
      update.call(this, t);
      window.probe = {
        x: this.position.x, y: this.position.y, z: this.camera.zoom, cx: this.target.x,
        width: this.scale.width, height: this.scale.height, seated: this.seated?.id,
      };
    };
  });
  const probe = () => page.evaluate(() => window.probe);
  await page.waitForFunction(() => !!window.probe);
  const start = await probe();
  const box = await page.locator("#joy").boundingBox();
  const middle = [box.x + box.width / 2, box.y + box.height / 2];
  await touch("Start", middle);
  await touch("Move", [middle[0], middle[1] - 30]);
  await page.waitForFunction(y => window.probe.y < y - 15, start.y);
  await touch("Cancel");
  await page.waitForFunction(() => !document.querySelector("#joy").classList.contains("active"));
  const stopped = await probe();
  await page.waitForTimeout(180);
  assert.equal((await probe()).y, stopped.y);
  await touch("Start", [180, 280]);
  await touch("Move", [235, 280]);
  await touch("End");
  await page.waitForFunction(x => window.probe.cx < x - 10, stopped.cx);
  await touch("Start", [120, 320], [250, 320]);
  await touch("Move", [90, 320], [280, 320]);
  await touch("End");
  await page.waitForFunction(z => window.probe.z > z * 1.25, stopped.z);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await tap("#overview");
  await page.waitForSelector('#overview[aria-pressed="true"]');
  await tap("#follow");
  await page.waitForSelector('#follow[aria-pressed="true"]');
  await tap("#account");
  await tap("#sign-in");
  await tap("#search");
  await page.fill("#query", "teknis-7");
  await tap('[data-desk="teknis-7"]');
  await tap("#book");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => window.probe.width === 844);
  await page.waitForFunction(() => window.probe.seated === "teknis-7", null, { timeout: 40000 });
  await page.getByText(/26 dari 31 tersedia/).first().waitFor();
  await page.setViewportSize({ width: 384, height: 714 });
  await page.waitForFunction(() => window.probe.width === 384);
  assert.equal((await probe()).seated, "teknis-7");
  await tap("#my-desk");
  await tap("#book");
  await tap("#release");
  await page.getByText(/27 dari 31 tersedia/).first().waitFor();
  console.log("Joystick, pembatalan sentuhan, geser, cubit, kamera, rotasi, tangga, duduk dan pembatalan lulus.");
}, { hasTouch: true, isMobile: true, viewport: { width: 384, height: 714 } });
