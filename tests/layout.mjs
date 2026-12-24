import { loungeAt, approach } from "../js/systems/seats.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layoutModel, openingRange } from "../js/admin/layout.js";
import { catalog, extendColliders, rotatedKey, turns } from "../js/admin/orientation.js";
const json = (k) => JSON.parse(readFileSync(new URL("../maps/" + k + ".json", import.meta.url), "utf8"));
const colliders = json("colliders");
extendColliders(colliders);
const model = layoutModel([json("lantai1"), json("lantai2")], colliders);
const initial = model.defaults;
const original = JSON.stringify(initial);
const { plans } = model.inspect(initial);
for (const [i, plan] of plans.entries()) {
  for (const key of ["desks", "furniture", "doors", "windows", "walls"])
    assert.deepEqual(plan[key], model.bases[i][key]);
}
for (const map of plans) {
  assert.equal(model.placement(map).flagged.size, 0);
  for (const d of map.desks) assert.equal(loungeAt(map, d.seat.x, d.seat.y), null);
}
const lobby = plans[0];
for (const sofa of lobby.furniture.filter((o) => o.key === "sofa"))
  for (const x of [-36, 0, 36]) {
    const seat = loungeAt(lobby, sofa.x + x, sofa.y);
    assert.equal(seat.x, sofa.x + x);
    assert.equal(seat.row, 0);
    const goal = approach(lobby, lobby.start, seat);
    assert(goal && lobby.clear(goal.x, goal.y));
  }
for (const [turn, row] of [0, 1, 3, 2].entries()) {
  const draft = structuredClone(initial.floors[0]);
  draft.furniture.push({ key: "sofa", turn, x: 1030, y: 900 });
  const map = model.build(0, draft);
  const seat = loungeAt(map, 1030, 900);
  assert.equal(seat.row, row);
  assert(approach(map, map.start, seat));
}
const collision = structuredClone(initial.floors[0]);
collision.furniture.push({ ...collision.furniture[2] });
const overlap = model.build(0, collision);
assert(model.placement(overlap).flagged.has(overlap.furniture.at(-1)));
const invalidOpening = structuredClone(initial.floors[0]);
invalidOpening.windows[0] = -72;
assert.equal(model.placement(model.build(0, invalidOpening)).flagged.size, 2);
const ids = plans.flatMap((m) => m.desks.map((d) => d.id));
assert.equal(new Set(ids).size, 48);
const ipds = plans[0].desks.filter((d) => d.room === "IPDS" && d.y === 981);
assert.deepEqual(ipds.map((d) => d.id), ["ipds-1", "ipds-2", "ipds-3", "ipds-6"]);
for (const [i, desk] of ipds.entries()) {
  assert.equal(desk.x, ipds[0].x - 160 * i);
  assert(desk.seat.y < desk.y);
}
for (const id of ["teknis-2", "teknis-7"]) {
  const desk = plans[1].desks.find((d) => d.id === id);
  assert.equal(desk.room, "Teknis");
  assert(desk.seat.x < desk.x);
}
for (const key of [...Object.keys(catalog), ...plans.flatMap((p) => p.desks.map((d) => d.key))]) {
  for (let turn = 0; turn < turns(key); turn++) {
    const rotated = rotatedKey(key, turn);
    if (!key.startsWith("kursi")) assert(colliders[rotated], rotated);
  }
}
const edited = structuredClone(initial);
edited.floors[0].desks[0].turn = 1;
edited.floors[0].desks[0].tools = ["printer", "pc", "pc"];
edited.floors[0].furniture[2].turn = 1;
edited.floors[0].doors[0] = 80;
edited.floors[1].windows[0] = -16;
const saved = model.inspect(edited);
assert.deepEqual(
  saved.plans.flatMap((m) => m.desks.map((d) => d.id)),
  ids,
);
const one = saved.plans[0];
assert.equal(one.desks[0].key, "meja_S");
assert.equal(one.desks[0].seat.y, one.desks[0].y + 69);
assert.deepEqual(one.desks[0].tools, ["pc", "printer"]);
const cabinet = one.furniture.find((o) => o.key === "lemari-r1");
const [x, y, u, v] = cabinet.boxes[0];
assert.equal(u - x, 32);
assert.equal(v - y, 64);
assert(!one.clear(896, 1060));
assert(one.clear(896, 1152));
assert.equal(saved.plans[1].windows[0][1], 1264);
assert.equal(openingRange(model.bases[0], "doors", 9).max, 0);
assert.deepEqual(model.inspect(JSON.parse(JSON.stringify(saved.data))).data, saved.data);

// An older export can contain custom positions, facilities and openings on both floors.
const additions = ["ipds-6", "teknis-2", "teknis-7"];
const legacy = structuredClone(saved.data);
legacy.version = 1;
for (const floor of legacy.floors) floor.desks = floor.desks.filter((d) => !additions.includes(d.id));
const custom = legacy.floors[1].desks.find((d) => d.id === "teknis-8");
custom.x -= 8;
custom.tools = ["scanner"];
const oldJSON = JSON.stringify(legacy);
const upgraded = model.inspect(legacy).data;
assert.equal(upgraded.version, 2);
assert.equal(JSON.stringify(legacy), oldJSON);
for (const [i, floor] of upgraded.floors.entries()) {
  const previous = legacy.floors[i];
  assert.deepEqual({ ...floor, desks: floor.desks.filter((d) => !additions.includes(d.id)) }, previous);
  assert.deepEqual(
    floor.desks.filter((d) => additions.includes(d.id)),
    initial.floors[i].desks.filter((d) => additions.includes(d.id)),
  );
}
const duplicate = JSON.parse(oldJSON);
duplicate.floors[0].desks[0].id = duplicate.floors[0].desks[1].id;
assert.throws(() => model.inspect(duplicate), /Identitas/);
const incomplete = JSON.parse(oldJSON);
incomplete.floors[0].desks.pop();
assert.throws(() => model.inspect(incomplete), /Jumlah/);
const blocked = JSON.parse(oldJSON);
blocked.floors[0].furniture.push({ key: "tanaman", x: 336, y: 981, turn: 0 });
assert.throws(() => model.inspect(blocked), (err) => {
  assert.match(err.message, /IPDS-6.*bertumpuk/);
  assert.equal(err.draft.version, 2);
  assert.equal(err.draft.floors[0].desks.length, 17);
  assert.deepEqual(err.draft.floors[0].furniture, blocked.floors[0].furniture);
  return true;
});
function invalid(fn, match) {
  const data = structuredClone(initial);
  fn(data.floors[0]);
  assert.throws(() => model.inspect(data), match);
}
invalid((f) => f.desks.pop(), /Jumlah/);
invalid((f) => (f.desks[0].id = "tu-1"), /Identitas/);
invalid((f) => (f.desks[0].turn = 4), /rotasi/);
invalid((f) => (f.desks[0].tools = ["unknown"]), /Fasilitas/);
invalid((f) => (f.furniture[0].key = "unknown"), /Jenis/);
invalid((f) => f.furniture.push({ ...f.furniture[2] }), /bertumpuk/);
invalid((f) => f.furniture.push({ key: "tanaman", x: 1178, y: 400, turn: 0 }), /tangga/);
invalid((f) => f.furniture.push({ key: "tanaman", x: 1088, y: 1200, turn: 0 }), /terhalang/);
invalid((f) => (f.doors[9] = 1), /Bukaan/);
invalid((f) => (f.windows[0] = -72), /bertumpuk/);
assert.equal(JSON.stringify(initial), original);
const shared = json("layout");
if (shared !== null) model.inspect(shared);
console.log("Denah dua lantai, 48 ID, rotasi, fasilitas, bukaan, rute dan validasi JSON lolos.");
