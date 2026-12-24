import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  newGait,
  feet,
  step,
  restFrame,
  SPEED,
  STRIDE,
  AVATAR_SCALE,
  rows,
  modelKeys,
} from "../js/systems/gait.js";
import { legs } from "../js/systems/legs.js";
import { specs } from "../js/systems/art.js";
const config = JSON.parse(readFileSync(new URL("../assets/pack.json", import.meta.url)));
let comparisons = 0;
for (const model of modelKeys) {
  const set = config.variants[model] || config.character;
  for (const key of ["idle", "walk", "run", "sit"]) {
    const header = readFileSync(new URL("../assets/" + set[key][0], import.meta.url));
    assert.equal(header.toString("ascii", 1, 4), "PNG");
    assert.deepEqual([header.readUInt32BE(16), header.readUInt32BE(20)], specs[key]);
  }
}
for (const mode of ["idle", "sit"]) {
  assert.equal(new Set(Array.from({ length: 400 }, (_, i) => restFrame(mode, i * 10))).size, 4);
}
for (const scale of [1, AVATAR_SCALE])
  for (const fps of [30, 60, 120]) {
    for (const mode of ["walk", "run"]) {
      for (const [vx, vy] of [...rows, [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const dt = 1 / fps,
          ds = SPEED[mode] * dt;
        const dx = (vx * ds) / Math.hypot(vx, vy),
          dy = (vy * ds) / Math.hypot(vx, vy);
        let x = 13.18,
          y = 23.17;
        const state = newGait();
        let previous = [null, null];
        for (let i = 1; i <= fps * 3; i++) {
          x += dx;
          y += dy;
          assert(step(state, dx, dy, dt, ds, scale));
          feet(state, x / scale, y / scale);
          assert.equal(state.mode, mode);
          const expected = (i * ds) / (STRIDE[mode] * scale);
          assert(Math.abs(Math.sin((state.phase - expected) * Math.PI)) < 1e-9);
          for (let j = 0; j < 2; j++) {
            const f = state.feet[j];
            if (!f.planted) {
              previous[j] = null;
              continue;
            }
            const sole = [
              (Math.round(x / scale) + f.pixelX) * scale,
              (Math.round(y / scale) + f.pixelY) * scale,
            ];
            if (previous[j]) {
              assert.deepEqual(sole, previous[j]);
              comparisons++;
            }
            previous[j] = sole;
          }
        }
        const before = state.phase;
        assert.equal(step(state, 0, 0, dt), false);
        assert.equal(state.phase, before);
        assert(step(state, 0, -1, dt));
        assert.equal(state.row, 3);
      }
    }
  }
// Keep the extended stride on the dynamic canvas, including diagonal poses.
const ctx = {
  fillRect(x, y, w, h) {
    assert(x >= -8 && x + w <= 40 && y >= -4 && y + h <= 76);
  },
};
for (const model of modelKeys) {
  for (const mode of ["walk", "run"])
    for (const [row, [x, y]] of rows.entries()) {
      for (let i = 0; i < 128; i++) {
        const g = { ...newGait(), mode, row, x, y, phase: i / 128, settle: 1 };
        feet(g);
        legs(ctx, model, g, Math.round(g.phase * 8) % 8);
      }
    }
}
console.log(
  "12 sheets, 8 headings at 30/60/120 Hz,",
  comparisons,
  "consecutive planted samples and 3072 leg poses OK",
);
