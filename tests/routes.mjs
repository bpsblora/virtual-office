// Run with Node 22.7+ from any directory. No internet or Google Sheets required.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createPlan, route, lineClear, deskAt } from "../js/systems/plan.js";
import { specs } from "../js/systems/art.js";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const colliders = json("../maps/colliders.json");
// Frozen reservation IDs are checked even when the original project is absent.
const expected = json("./fixtures/desk-ids.json");
const ids = new Set();
let total = 0;
for (const floor of [1, 2]) {
  const path = "maps/lantai" + floor + ".json";
  const m = createPlan(json("../" + path), floor, colliders);
  assert.deepEqual(
    m.desks.map((d) => d.id).sort(),
    expected[floor],
    "ID reservasi berubah di lantai " + floor,
  );
  const stairs = { x: m.stair.x, y: m.stair.y + 24 };
  function check(start, end, label, tolerance = 16, exact = true) {
    assert(m.clear(start.x, start.y), "Titik awal terhalang " + label);
    const points = route(m, start, end, tolerance);
    assert(points, "Tidak ada rute " + label);
    let p = start;
    for (const q of points) {
      assert(lineClear(m, p, q), "Rute terhalang " + label);
      p = q;
    }
    assert(Math.hypot(p.x - end.x, p.y - end.y) <= (exact ? 0.01 : tolerance), "Tidak sampai " + label);
    total++;
  }
  for (const o of m.furniture) assert(Object.hasOwn(specs, o.key), "Ukuran aset " + o.key);
  check(m.start, stairs, "tangga");
  check(m.arrival, stairs, "tangga kembali");
  for (const d of m.desks) {
    assert(!ids.has(d.id));
    ids.add(d.id);
    assert.equal(deskAt(m, d.x, d.y)?.id, d.id);
    assert.equal(deskAt(m, d.seat.x, d.seat.y)?.id, d.id);
    check(m.start, d.seat, d.id);
    check(m.arrival, d.seat, d.id);
    check(d.seat, stairs, d.id);
    const x = d.seat.x + Math.sign(d.seat.x - d.x) * 36,
      y = d.seat.y + Math.sign(d.seat.y - d.y) * 36;
    check(m.arrival, { x, y }, "kunjungan " + d.id, 68, false);
  }
  console.log("Lantai", floor, m.desks.length, "meja");
}
assert.equal(ids.size, 48);
assert.equal(total, 196);
console.log(ids.size, "ID unik dan", total, "rute lolos.");
