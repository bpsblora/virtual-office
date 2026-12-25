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
const gb = bytes => (bytes / 1e9).toFixed(3);
function payloads(occupiedCount) {
  const occupied = ids.slice(0, occupiedCount);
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
  return { full, compact };
}

// One initial read plus the periodic reads while the page remains visible.
// Live media, user actions and extra refreshes are outside this estimate.
function usage([staff = 37, bookingMinutes = 3, teamSize = 10, meetings = 4, wfaDays = 1]) {
  for (const n of [staff, bookingMinutes, teamSize, meetings, wfaDays]) assert(Number.isSafeInteger(n));
  assert(staff > 0 && bookingMinutes > 0 && bookingMinutes <= 1440);
  assert(teamSize >= 0 && teamSize <= staff && meetings >= 0 && wfaDays >= 0 && wfaDays <= 22);
  const reads = (people, times, minutes) => people * times * (1 + Math.floor(minutes * 60 / 30));
  const { full, compact } = payloads(Math.min(ids.length, staff));
  console.log({ staff, bookingMinutes, teamSize, meetings, wfaDays, fullBytes: full.length });
  for (const briefingMinutes of [0, 15, 120]) {
    const booking = reads(staff, 22 - wfaDays, bookingMinutes);
    const briefing = briefingMinutes ? reads(teamSize, meetings, briefingMinutes) : 0;
    const casual = reads(Math.min(staff, 5), 8, 10);
    const assembly = reads(staff, wfaDays * 2, 15);
    const total = booking + briefing + casual + assembly;
    assert(Number.isSafeInteger(total * full.length));
    console.log({ briefingMinutes, booking, briefing, casual, assembly, total,
      fullGB: gb(total * full.length), compactGB: gb(total * compact.length) });
  }
}

if (process.argv[2] === "--pola") {
  assert(process.argv.length <= 8, "Gunakan --pola [pegawai menitPesan anggotaTim jumlahBriefing hariWFA]");
  usage(process.argv.slice(3).map(Number));
} else {
  const [hours = 8, days = 22, seconds = 30] = process.argv.slice(2).map(Number);
  assert(hours > 0 && hours <= 24 && Number.isInteger(days) && days >= 1 && days <= 31);
  assert(Number.isSafeInteger(seconds) && seconds > 0);
  const perTab = Math.floor(hours * 3600 / seconds);
  assert(perTab > 0, "Interval melebihi waktu aktif.");
  console.log({ hours, days, seconds, perTab });
  for (const tabs of [12, 24, 48]) {
    const { full, compact } = payloads(tabs);
    const daily = tabs * perTab;
    const monthly = daily * days;
    console.log({ tabs, daily, monthly, fullBytes: full.length, fullGB: gb(full.length * monthly),
      gzipGB: gb(gzipSync(full).length * monthly), compactGB: gb(compact.length * monthly),
      bytesPerPollAt5GB: Math.floor(5e9 / monthly) });
  }
}
