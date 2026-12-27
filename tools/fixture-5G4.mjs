// In-memory rehearsal, without file import, Google credentials or deployment URLs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeAvatar } from "../js/profile/model.js";
import { packAvatar } from "../js/profile/avatar-config.js";
import { packAvatar as packV1 } from "../tests/fixtures/avatar-v1.mjs";

const floors = JSON.parse(readFileSync(new URL("../tests/fixtures/desk-ids.json", import.meta.url)));
const rooms = { ipds: "IPDS", pengolahan: "Pengolahan", teknis: "Teknis", tu: "Tata Usaha" };
const inventory = Object.entries(floors).flatMap(([floor, ids]) => ids.map(id => ({
  id, lantai: Number(floor), ruang: rooms[id.split("-")[0]] ?? "PST", aktif: true,
})));
export const day = "2026-12-25";
export const employee = i => String(i + 1).padStart(4, "0");
const batch = "sintetis-5g4";
const legacy = ["tu-1", "tu-1", "tu-2", "tu-3", "tu-4"].map((meja, i) => ({
  tanggal: "2026-12-03", jam: "09:0" + i + ":00", meja, nama: "Uji", status: "aktif", pegawai_id: employee(0),
}));

export function fixture() {
  const pegawai = Array.from({ length: 37 }, (_, i) => ({
    pegawai_id: employee(i), nama: i < 2 ? "Uji" : "Uji " + i, avatar: "", token: "TIDAK-DIIMPOR-" + i,
  }));
  const v1 = { ...normalizeAvatar(null, "hijab"), note: { desk: "ipds-6", day, text: "A".repeat(48) } };
  const v2 = { ...normalizeAvatar(null, "wanita"), note: { desk: "teknis-7", day, text: '"'.repeat(48) } };
  pegawai[0].avatar = JSON.stringify(packV1(v1));
  pegawai[1].avatar = JSON.stringify(packAvatar(v2));
  pegawai[2].avatar = JSON.stringify({ shirt: 0xffaa22, style: 3, hair: 0x630042,
    note: { desk: "tu-5", day: "2026-12-24", text: "kedaluwarsa" } });
  const reservasi = structuredClone(legacy);
  for (const [i, meja] of ["ipds-6", "teknis-7", "tu-5"].entries()) {
    reservasi.push({ tanggal: day, jam: "08:00:00", meja, nama: pegawai[i].nama,
      status: i === 2 ? "batal" : "aktif", pegawai_id: employee(i) });
  }
  return { batch, pegawai, meja: structuredClone(inventory), reservasi,
    pegawai_token_lama: [["TIDAK-DIIMPOR-LAMA", "Uji"]], Sheet1: [] };
}

export function prepare(source) {
  assert.equal(source.batch, batch);
  assert.equal(source.meja.length, 48);
  const meja = inventory.map(expected => {
    const row = source.meja.find(x => x.id === expected.id);
    assert(row && row.lantai === expected.lantai && row.ruang === expected.ruang && typeof row.aktif === "boolean");
    return [row.id, row.lantai, row.ruang, row.aktif];
  });
  const people = new Map();
  for (const { pegawai_id: id, nama } of source.pegawai) {
    assert(typeof id === "string" && id.trim() === id && id && !people.has(id) && nama.trim());
    people.set(id, nama);
  }
  // Exclude only the five confirmed rows in this frozen synthetic export.
  assert.deepEqual(source.reservasi.slice(0, legacy.length), legacy);
  const records = source.reservasi.slice(legacy.length).map((r, i) => {
    const time = r.tanggal + "T" + r.jam;
    assert(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(time));
    assert.equal(new Date(time + "Z").toISOString().slice(0, 19), time);
    assert(people.has(r.pegawai_id) && people.get(r.pegawai_id) === r.nama);
    assert(meja.some(([id]) => id === r.meja) && ["aktif", "batal"].includes(r.status));
    return { ...r, line: i + 2 + legacy.length, time: time + "+07:00", note: null };
  });
  const held = new Set();
  for (const row of records.filter(r => r.status === "aktif")) {
    if (records.some(other => other !== row && other.tanggal === row.tanggal && other.status === "aktif" &&
        (other.meja === row.meja || other.pegawai_id === row.pegawai_id))) held.add(row.line);
  }
  assert.equal(held.size, 0, "Konflik baris " + [...held].join(","));
  const profil = [];
  for (const { pegawai_id: id, avatar } of source.pegawai) {
    if (avatar === "") continue;
    assert(avatar.length <= 400);
    const raw = JSON.parse(avatar);
    assert(raw && typeof raw === "object" && !Array.isArray(raw));
    const { note, ...look } = raw;
    const normalized = normalizeAvatar(look);
    for (const key of Object.keys(look)) {
      if (key === "v2") assert(Array.isArray(look.v2) && [14, 25].includes(look.v2.length));
      // The short V1 hijab profile stored the wrap colour in the hair field.
      else if (key === "hair" && !look.v2 && look.style === 3 && look.wrapColor == null)
        assert.equal(normalized.wrapColor, look.hair);
      else assert(Object.hasOwn(normalized, key) && look[key] === normalized[key]);
    }
    if (look.v2) assert.deepEqual(packAvatar({ ...normalized, ...(note ? { note } : {}) }), raw);
    if (note != null) {
      assert(typeof note.text === "string" && note.text.length <= 48 && typeof note.desk === "string");
      const match = records.find(r => r.pegawai_id === id && r.status === "aktif" &&
        r.meja === note.desk && r.tanggal === day && note.day === day);
      if (match && note.text) match.note = note.text;
    }
    const packed = packAvatar(normalized);
    assert.deepEqual(normalizeAvatar(packed), normalized);
    profil.push([id, packed]);
  }
  const reservasi = records.map(r => [batch + "/reservasi/" + r.line, r.pegawai_id, r.meja, r.time, r.status, r.note]);
  assert.equal(reservasi.length + legacy.length, source.reservasi.length);
  return { pegawai: [...people], meja, profil, reservasi };
}
