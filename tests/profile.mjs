import assert from "node:assert/strict";
import { Office, today } from "../js/network/office.js";
import { normalizeAvatar, noteFor, UNIFORMS, uniform, avatarModel } from "../js/profile/model.js";
import { packAvatar, appearanceKey } from "../js/profile/avatar-config.js";
import { packAvatar as packLegacy, unpackAvatar as unpackLegacy } from "./fixtures/avatar-v1.mjs";

const day = today();
const id = "pengolahan-10";
const note = { day, desk: id, text: "a".repeat(48) };
const storage = new Map();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
  },
});
globalThis.sessionStorage = { setItem() {}, removeItem() {} };
globalThis.fetch = async () => assert.fail("Simulasi mencoba mengakses jaringan");
for (const kind of ["pria", "wanita", "hijab"]) {
  const base = normalizeAvatar(null, kind);
  assert.equal(avatarModel(base), kind);
  const keys = new Set();
  for (const [outfit, , , sleeve] of UNIFORMS) {
    for (const bottom of ["long", "short", "skirt", "sarong"]) {
      const shirt = normalizeAvatar({
        ...base,
        bottom,
        pattern: 1,
        bottomColor: 0x23456,
        ...uniform(outfit, sleeve, true),
      });
      assert.deepEqual(
        [shirt.bottom, shirt.pattern, shirt.bottomColor, shirt.outfit],
        [bottom, 1, 0x23456, outfit],
      );
    }
    const avatar = { ...base, ...uniform(outfit, sleeve), note, status: "Istirahat Kopi" };
    const payload = packAvatar(avatar);
    assert(JSON.stringify(payload).length <= 400);
    assert.deepEqual(normalizeAvatar(packLegacy(avatar)), avatar);
    assert.deepEqual(unpackLegacy(payload), avatar);
    assert.equal(noteFor(payload, id, day), note.text);
    assert.equal(noteFor(payload, id, "1970-01-01"), "");
    assert.equal(noteFor(payload, "ipds-1", day), "");
    keys.add(appearanceKey("sit", avatar));
  }
  assert.equal(keys.size, 7);
}
// Cover the short record and both compressed formats used in existing Sheets.
const sample = normalizeAvatar(null, "pria");
for (const [extra, count] of [
  [{}, 0],
  [{ status: "Istirahat Kopi", note }, 14],
  [{ status: "Istirahat Kopi", note: { ...note, text: '"'.repeat(48) } }, 25],
]) {
  const value = { ...sample, ...extra };
  const encoded = packAvatar(value);
  assert.equal(encoded.v2?.length ?? 0, count);
  assert.deepEqual(encoded, packLegacy(value));
  assert.deepEqual(unpackLegacy(encoded), value);
  assert.deepEqual(normalizeAvatar(encoded), value);
}
const older = normalizeAvatar({ shirt: 0xffaa22, style: 3, hair: 0x630042 });
assert.equal(older.wrapColor, 0x630042);
assert.equal(older.topColor, 0xffaa22);
assert.equal(normalizeAvatar({ style: 2 }).cap, true);
const demo = new Office(true, () => {});
await demo.read();
await demo.login("");
await assert.rejects(demo.saveAvatar({ ...older, note }), /Reservasi/);
await demo.book("reserve", id);
await demo.saveAvatar({ ...older, note });
assert.equal(demo.desks[id].a.note.text, note.text);
demo.logout();
assert.equal(demo.avatar, null);
const other = new Office(true, () => {});
await other.login("");
assert.deepEqual(other.avatar, older);

let deny = true,
  submitted;
globalThis.fetch = async (_, options) => {
  const data = JSON.parse(options.body || "{}");
  if (!data.a) return Response.json({ ok: true, tgl: day, desks: { [id]: { id: "test", n: "Nama" } } });
  assert.equal(data.token, "dummy");
  if (data.a === "login")
    return Response.json({ ok: true, deskNotes: true, id: "test", nama: "Nama", avatar: packLegacy(older) });
  if (data.a === "desks")
    return Response.json({ ok: true, tgl: day, desks: { [id]: { id: "test", n: "Nama" } } });
  assert.equal(data.a, "avatar");
  submitted = data.avatar;
  return Response.json(deny ? { ok: false, msg: "Ditolak" } : { ok: true });
};
const api = new Office(false, () => {});
await api.login("dummy");
await api.read();
assert.deepEqual(api.avatar, older);
const next = { ...older, ...uniform(4, 1), status: "Fokus Kerja", note };
await assert.rejects(api.saveAvatar(next), /Ditolak/);
assert.deepEqual(api.avatar, older);
assert(!api.pending);
deny = false;
const saving = api.saveAvatar(next);
await assert.rejects(api.saveAvatar(older), /Tunggu/);
await saving;
assert.deepEqual(api.avatar, next);
assert.deepEqual(api.desks[id].a, submitted);
assert.equal(api.mine, id);
const stale = api.saveAvatar(older);
api.logout();
await assert.rejects(stale, /Sesi/);
assert.equal(api.avatar, null);
assert(!api.desks[id].a.note);

// An older deployment must not accept a new note via this client.
globalThis.fetch = async (_, options) => {
  const data = JSON.parse(options.body || "{}");
  if (data.a === "login") return Response.json({ ok: true, id: "test", nama: "Uji", avatar: next });
  assert(!data.a);
  return Response.json({ ok: true, tgl: day, desks: { [id]: { id: "test", a: next } } });
};
await api.login("dummy");
await api.read();
assert(!api.canReadNotes && !api.avatar.note && !api.desks[id].a.note);
await assert.rejects(api.saveAvatar(next), /belum mendukung/);

// A member snapshot in flight must not repopulate the guest view after logout.
let finish;
api.repository.login = async () => ({ id: "test", nama: "Uji", deskNotes: true });
api.repository.getDesks = () => new Promise((resolve) => { finish = resolve; });
await api.login("dummy");
const delayed = api.read();
api.logout();
finish({ tgl: day, desks: { [id]: { id: "test", a: next } } });
await delayed;
assert(!api.user && !api.desks[id].a.note);
console.log("Profil V1 dan V2, 21 kombinasi seragam, catatan, simulasi, simpan dan sesi lolos.");
