// Offline sizing exercise. Read only the shipped desk IDs and synthetic profiles.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { normalizeAvatar } from "../js/profile/model.js";
import { packAvatar } from "../js/profile/avatar-config.js";

const floors = JSON.parse(readFileSync(new URL("../tests/fixtures/desk-ids.json", import.meta.url)));
const ids = Object.values(floors).flat();
assert.equal(new Set(ids).size, 48);
assert.equal(ids.length, 48);
const [hours = 8, days = 22, seconds = 30] = process.argv.slice(2).map(Number);
assert(hours > 0 && hours <= 24 && Number.isInteger(days) && days >= 1 && days <= 31);
assert(Number.isSafeInteger(seconds) && seconds > 0);
const perTab = Math.floor(hours * 3600 / seconds);
assert(perTab > 0, "Interval melebihi waktu aktif.");
const gb = bytes => (bytes / 1e9).toFixed(3);
console.log({ hours, days, seconds, perTab });
for (const tabs of [12, 24, 48]) {
  const occupied = ids.slice(0, tabs);
  const desks = Object.fromEntries(occupied.map((key, i) => {
    const model = ["pria", "wanita", "hijab"][i % 3];
    const a = packAvatar(normalizeAvatar(null, model));
    const number = String(i + 1).padStart(2, "0");
    return [key, { n: "Pegawai Uji " + number, a, id: "uji-" + number }];
  }));
  const snapshot = { ok: true, tgl: "2026-12-25", desks };
  const full = Buffer.from(JSON.stringify(snapshot));
  // Hypothetical availability-only response, not a change to the current API.
  const compact = Buffer.from(JSON.stringify({ ok: true, tgl: snapshot.tgl, occupied }));
  const daily = tabs * perTab;
  const monthly = daily * days;
  console.log({ tabs, daily, monthly, fullBytes: full.length, fullGB: gb(full.length * monthly),
    gzipGB: gb(gzipSync(full).length * monthly), compactGB: gb(compact.length * monthly),
    bytesPerPollAt5GB: Math.floor(5e9 / monthly) });
}
