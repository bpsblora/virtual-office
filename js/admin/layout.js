import { createPlan, route, lineClear, deskAt, tools } from "../systems/plan.js";
import { catalog, turns } from "./orientation.js";
export const version = 2;
const addedDesks = new Set(["ipds-6", "teknis-2", "teknis-7"]);
const check = (ok, msg) => {
  if (!ok) throw Error(msg);
};
const overlap = ([a, b, c, d], [x, y, u, v]) => a < u && b < v && c > x && d > y;
function initial(map) {
  return {
    desks: map.desks.map(({ id, x, y }) => ({ id, x, y, turn: 0, tools: [] })),
    furniture: map.furniture.filter((o) => !o.desk).map(({ key, x, y }) => ({ key, x, y, turn: 0 })),
    doors: map.doors.map(() => 0),
    windows: map.windows.map(() => 0),
  };
}
function line([x, y, u, v]) {
  return x === u ? { axis: "y", at: x, from: y, to: v } : { axis: "x", at: y, from: x, to: u };
}
export function openingRange(base, type, index) {
  const s = line(base[type][index]);
  const locked = type === "doors" && base.building.includes(s.at);
  let lo = s.from,
    hi = s.to;
  if (!locked) {
    const spans = base.walls.map(line).filter((w) => w.axis === s.axis && w.at === s.at);
    for (let changed = true; changed; ) {
      changed = false;
      for (const w of spans)
        if (w.from <= hi && w.to >= lo && (w.from < lo || w.to > hi)) {
          lo = Math.min(lo, w.from);
          hi = Math.max(hi, w.to);
          changed = true;
        }
    }
    for (const w of base.walls.map(line)) {
      if (w.axis === s.axis || w.from > s.at || w.to < s.at) continue;
      if (w.at <= s.from) lo = Math.max(lo, w.at);
      if (w.at >= s.to) hi = Math.min(hi, w.at);
    }
  }
  return { min: lo - s.from, max: hi - s.to, axis: s.axis };
}
// Version 1 stored 45 desks. Inserting the missing numbers shifts the indices in Teknis.
function upgradeFloor(data, defaults) {
  const old = data?.desks;
  const expected = defaults.desks.filter((d) => !addedDesks.has(d.id));
  check(Array.isArray(old) && old.length === expected.length, "Jumlah meja denah lama tidak sesuai.");
  const byId = new Map(old.map((d) => [d?.id, d]));
  check(expected.every((d) => byId.has(d.id)), "Identitas meja denah lama tidak sesuai.");
  return { ...data, desks: defaults.desks.map((d) => byId.get(d.id) ?? d) };
}
function normalize(base, data) {
  check(data && typeof data === "object", "Data lantai tidak lengkap.");
  const convert = (type, values, fn) => {
    const items = data[type];
    check(
      Array.isArray(items) && (type === "furniture" ? items.length <= 150 : items.length === values.length),
      "Jumlah objek tidak sesuai denah.",
    );
    return items.map(fn);
  };
  function pose(item, key) {
    check(
      item && [item.x, item.y, item.turn].every(Number.isInteger) && item.turn >= 0 && item.turn < turns(key),
      "Posisi atau rotasi tidak valid.",
    );
    return { x: item.x, y: item.y, turn: item.turn };
  }
  function offsets(type) {
    return convert(type, base[type], (n, i) => {
      const { min, max } = openingRange(base, type, i);
      check(Number.isInteger(n) && n >= min && n <= max, "Bukaan harus berada pada ruas dinding asal.");
      return n;
    });
  }
  return {
    desks: convert("desks", base.desks, (d, i) => {
      const { id, key } = base.desks[i];
      check(d?.id === id, "Identitas atau urutan meja berubah. Periksa " + id + ".");
      const selected = d.tools ?? [];
      check(
        Array.isArray(selected) && selected.every((k) => typeof k === "string" && Object.hasOwn(tools, k)),
        "Fasilitas tidak dikenal pada " + id + ".",
      );
      return { id, ...pose(d, key), tools: Object.keys(tools).filter((k) => selected.includes(k)) };
    }),
    furniture: convert("furniture", null, (item) => {
      check(
        typeof item?.key === "string" && (Object.hasOwn(catalog, item.key) || item.key === "kursi_W"),
        "Jenis furnitur tidak tersedia.",
      );
      return { key: item.key, ...pose(item, item.key) };
    }),
    doors: offsets("doors"),
    windows: offsets("windows"),
  };
}
function objectName(o) {
  return (
    o.desk?.id.toUpperCase() ||
    catalog[o.key.split("-r")[0]] ||
    (o.key.startsWith("kursi_") ? "Kursi" : o.key.replaceAll("_", " "))
  );
}
function footprint(o) {
  return o.boxes.length ? o.boxes : [[o.x - 12, o.y - 12, o.x + 12, o.y + 12]];
}
function conflicts(map) {
  const items = map.furniture,
    issues = new Map();
  const obstacles = [...map.walls, ...map.doors, map.stairBox];
  const footprints = items.map(footprint);
  const issue = (tag, message, ...parts) => issues.set(tag, { message, parts });
  // Some adjoining pieces in the source artwork overlap slightly. Only grandfather exact original pairs.
  const tag = (o) => [o.key, o.desk?.id, o.x, o.y].join("/");
  for (const [i, o] of items.entries()) {
    const [l, t, r, b] = map.building;
    for (const box of footprints[i]) {
      if (box[0] < l || box[1] < t || box[2] > r || box[3] > b)
        issue(tag(o), "Posisi " + objectName(o) + " di luar gedung.", o);
      for (const wall of obstacles) {
        if (overlap(box, wall))
          issue(tag(o) + "@" + wall, objectName(o) + " menutupi dinding, pintu atau tangga.", o, wall);
      }
      for (let j = i + 1; j < items.length; j++) {
        const other = items[j];
        if (o.desk && other.desk === o.desk) continue;
        if (footprints[j].some((q) => overlap(box, q)))
          issue(
            [tag(o), tag(other)].sort().join("|"),
            objectName(o) + " bertumpuk dengan " + objectName(other) + ".",
            o,
            other,
          );
      }
    }
  }
  return issues;
}
// Shared by the drag preview and the full worker validation.
function placement(map, baseline) {
  const openings = [...map.doors, ...map.windows];
  const lines = openings.map(line),
    flagged = new Set();
  let message = "";
  function flag(text, parts) {
    message ||= text;
    for (const part of parts) flagged.add(part);
  }
  for (const [i, s] of lines.entries())
    for (let j = i + 1; j < lines.length; j++) {
      const w = lines[j];
      if (s.axis === w.axis && s.at === w.at && s.from < w.to && s.to > w.from)
        flag("Pintu atau jendela bertumpuk.", [openings[i], openings[j]]);
    }
  for (const [tag, issue] of conflicts(map)) if (!baseline.has(tag)) flag(issue.message, issue.parts);
  return { message, flagged };
}
function validate(map, baseline) {
  const { message } = placement(map, baseline);
  check(!message, message);
  const stairs = { x: map.stair.x, y: map.stair.y + 24 };
  const path = (a, b, label) => {
    const error = "Jalur ke " + label + " terhalang.";
    check(map.clear(a.x, a.y) && map.clear(b.x, b.y), error);
    const points = route(map, a, b);
    check(points?.length, error);
    let p = a;
    for (const q of points) {
      check(lineClear(map, p, q), error);
      p = q;
    }
    check(p.x === b.x && p.y === b.y, error);
  };
  path(map.start, stairs, "tangga");
  path(map.arrival, stairs, "tangga kembali");
  if (map.entrance) path(map.entrance, map.start, "lobi");
  for (const [index, [x, y, u, v]] of map.doors.entries()) {
    if (y === v && y === map.building[1]) continue; // The north perimeter opening is outside the navigable area.
    path(map.start, { x: (x + u) / 2, y: (y + v) / 2 }, "pintu " + (index + 1));
  }
  for (const desk of map.desks) {
    check(
      deskAt(map, desk.seat.x, desk.seat.y) === desk && deskAt(map, desk.x, desk.y) === desk,
      "Meja atau kursi " + desk.id + " tidak dapat dipilih.",
    );
    path(map.start, desk.seat, desk.id);
    if (map.start !== map.arrival) path(map.arrival, desk.seat, desk.id);
    path(desk.seat, stairs, "tangga dari " + desk.id);
  }
}

export function layoutModel(sources, colliders) {
  const build = (i, data) => createPlan(sources[i], i + 1, colliders, data);
  const bases = sources.map((_, i) => build(i, null));
  const defaults = { version, floors: bases.map(initial) };
  const known = bases.map(conflicts);
  function prepare(raw) {
    check(
      (raw?.version === version || raw?.version === 1) &&
        Array.isArray(raw.floors) && raw.floors.length === bases.length,
      "Gunakan JSON tata ruang SIREJA V2.",
    );
    const floors = bases.map((base, i) => {
      try {
        const source = raw.version === 1 ? upgradeFloor(raw.floors[i], defaults.floors[i]) : raw.floors[i];
        return normalize(base, source);
      } catch (err) {
        throw Error("Lantai " + (i + 1) + " · " + err.message);
      }
    });
    return { version, floors };
  }
  function inspect(raw) {
    const data = prepare(raw);
    const plans = data.floors.map((floor, i) => {
      try {
        const plan = build(i, floor);
        validate(plan, known[i]);
        return plan;
      } catch (err) {
        const error = Error("Lantai " + (i + 1) + " · " + err.message);
        // A new desk may collide with a custom layout. Keep it editable, never activate it.
        if (raw.version === 1) error.draft = data;
        throw error;
      }
    });
    return { plans, data };
  }
  return { build, bases, defaults, inspect, placement: (plan) => placement(plan, known[plan.floor - 1]) };
}
