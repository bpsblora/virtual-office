// Run explicitly from the project root. Only use a trusted local copy of Code.gs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Office } from "../js/network/office.js";
import { GasSheetsAdapter } from "../js/network/repository.js";
import { normalizeAvatar, noteFor } from "../js/profile/model.js";
import { localGas } from "./local-gas.mjs";

const source = readFileSync(process.argv[2] ?? "../backend/fase-5B.1/Code.gs", "utf8");
const coords = { lat: 0, lng: 0 };
const client = () => new Office(false, () => {});
const adapter = new GasSheetsAdapter();
const reserve = (token, desk) => adapter.createReservation({ token, desk, coords });
const cancel = (token, desk) => adapter.cancelReservation({ token, desk });
const token = "contoh-a", second = "contoh-b";

function setup() {
  const gas = localGas(source);
  const memory = new Map();
  globalThis.sessionStorage = {
    setItem: (key, value) => memory.set(key, value),
    getItem: (key) => memory.get(key) ?? null,
    removeItem: (key) => memory.delete(key),
  };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { geolocation: { getCurrentPosition: (ok) => ok({ coords: { latitude: 0, longitude: 0 } }) } },
  });
  globalThis.fetch = async (_, { method = "GET", headers, body }) => {
    if (method === "POST") assert.equal(headers["Content-Type"], "text/plain");
    return Response.json(gas.request(method, body));
  };
  return gas;
}

test("Login menolak token salah, ambigu atau tanpa ID dan membedakan dua nama sama", async () => {
  const { tables } = setup();
  const a = client(), b = client();
  await assert.rejects(a.login("tidak-valid"), /Token/);
  await a.login("  CONTOH-A ");
  await b.login(second);
  assert.equal(a.user.name, b.user.name);
  assert.notEqual(a.user.id, b.user.id);
  tables.pegawai[2][0] = "CONTOH-A";
  await assert.rejects(adapter.login(token), /Token/);
  tables.pegawai[2][0] = second;
  tables.pegawai[1][3] = "";
  await assert.rejects(adapter.login(token), /Token/);
  assert.equal(tables.reservasi.length, 1);
});

test("Setiap meja bisa dipesan, terlihat dari klien lain, lalu dibatalkan", async () => {
  const { tables, day } = setup();
  const user = client(), viewer = client();
  await user.login(token);
  await viewer.login(second);
  await user.read();
  for (const [id] of tables.meja.slice(1)) {
    await user.book("reserve", id);
    assert.equal(user.mine, id);
    assert.deepEqual(tables.reservasi.at(-1), [day, "09:00:00", id, user.user.name, "aktif", user.user.id]);
    await viewer.read();
    assert.equal(viewer.desks[id].id, user.user.id);
    assert(!viewer.mine);
    assert.equal((await adapter.login(token)).my, id);
    await user.book("cancel", id);
    assert.equal(tables.reservasi.at(-1)[4], "batal");
    await viewer.read();
    assert.deepEqual(viewer.desks, {});
    assert(!user.mine);
  }
  assert.equal(tables.reservasi.length, 49);
  assert(tables.reservasi.slice(1).every((row) => row[4] === "batal"));
});

test("Riwayat lama, meja nonaktif, konflik antarpengguna dan reservasi kedua", async () => {
  const { tables } = setup();
  const old = ["2000-01-01", "08:00:00", "ipds-6", "Pegawai Uji", "aktif", "pegawai-a"];
  tables.reservasi.push([...old]);
  tables.meja.find(([id]) => id === "tu-1")[3] = false;
  await assert.rejects(reserve(token, "tu-1"), /tidak tersedia/);
  await assert.rejects(reserve(token, "teknis-25"), /tidak tersedia/);
  await assert.rejects(reserve("invalid", "ipds-6"), /Token/);
  await reserve(token, "ipds-6");
  await assert.rejects(reserve(second, "ipds-6"), /diambil/);
  await assert.rejects(reserve(token, "teknis-2"), /memiliki meja/);
  await assert.rejects(cancel(second, "ipds-6"), /Tidak ada/);
  await reserve(second, "teknis-2");
  await cancel(token, "ipds-6");
  assert.equal((await adapter.login(second)).my, "teknis-2");
  assert.deepEqual(tables.reservasi[1], old);
  assert.equal(tables.reservasi.length, 4);
});

test("Pembatalan dari layar lama ditolak dan status terbaru dapat dimuat kembali", async () => {
  const { tables } = setup();
  const user = client();
  await user.login(token);
  await user.read();
  await user.book("reserve", "ipds-6");
  await cancel(token, "ipds-6");
  await reserve(token, "teknis-7");
  await assert.rejects(user.book("cancel", "ipds-6"), /Meja berubah/);
  await user.read();
  assert.equal(user.mine, "teknis-7");
  assert.equal(tables.reservasi.at(-1)[4], "aktif");
  await user.book("cancel", "teknis-7");
  await assert.rejects(cancel(token, "teknis-7"), /Tidak ada/);
});

test("Reservasi ganda tidak dibatalkan otomatis, pemanggilan lama V1 tetap terbatas", async () => {
  const { tables, request } = setup();
  await reserve(token, "teknis-2");
  const legacy = () => request("POST", JSON.stringify({ a: "cancel", token }));
  const row = [...tables.reservasi[1]];
  tables.reservasi.push([...row]);
  tables.reservasi[2][2] = "teknis-7";
  await assert.rejects(cancel(token, row[2]), /ganda/);
  assert.equal(legacy().ok, false);
  tables.reservasi[2] = [...row];
  tables.reservasi[2][5] = "pegawai-b";
  await assert.rejects(cancel(token, row[2]), /konsisten/);
  assert.deepEqual(tables.reservasi[1], row);
  assert.equal(tables.reservasi[2][4], "aktif");
  tables.reservasi.pop();
  assert.equal(legacy().ok, true);
  assert.equal(tables.reservasi[1][4], "batal");
});

test("Catatan hanya tersedia untuk pegawai, hilang saat batal dan tidak kembali saat pesan ulang", async () => {
  const { day, tables } = setup();
  const user = client(), desk = "teknis-7";
  await user.login(token);
  await user.read();
  await user.book("reserve", desk);
  const note = { desk, day, text: "Catatan uji" };
  const profile = normalizeAvatar({ glasses: true, status: "Fokus Kerja", note });
  await user.saveAvatar(profile);
  const saved = tables.pegawai[1][2];
  assert(saved.length > 0 && saved.length <= 400);
  assert.equal(tables.pegawai[2][2], "");
  const guest = await adapter.getDesks();
  assert.equal(guest.desks[desk].a.status, profile.status);
  assert(!Object.hasOwn(guest.desks[desk].a, "note"));
  await assert.rejects(adapter.getDesks("invalid"), (e) => e.authRequired);
  const snapshot = await adapter.getDesks(second);
  assert.deepEqual(normalizeAvatar(snapshot.desks[desk].a), profile);
  assert(!JSON.stringify(await adapter.getDesks()).includes(note.text));
  assert(!JSON.stringify(snapshot).includes(token));
  user.logout();
  assert(!user.desks[desk].a.note);
  await user.login(token);
  assert.deepEqual(user.avatar, profile);
  assert.equal(noteFor(user.avatar, desk, day), note.text);
  await user.book("cancel", desk);
  const cleared = tables.pegawai[1][2];
  assert(!JSON.parse(cleared).note);
  assert.equal(JSON.parse(cleared).status, profile.status);
  await user.book("reserve", "ipds-6");
  assert.equal(noteFor(user.avatar, user.mine, day), "");
  const moved = (await adapter.getDesks()).desks[user.mine].a;
  assert.equal(noteFor(moved, user.mine, day), "");
  assert(!moved.note);
  assert(!(await adapter.getDesks(second)).desks[user.mine].a.note);
  await assert.rejects(user.saveAvatar(profile), /Reservasi berubah/);
  assert.equal(tables.pegawai[1][2], cleared);
  await user.book("cancel", user.mine);
  await user.book("reserve", desk);
  assert(!(await adapter.getDesks(second)).desks[desk].a.note);
});

test("Server menolak catatan salah pemilik, meja, tanggal, panjang dan kepemilikan ganda", async () => {
  const { day, tables, request } = setup();
  const desk = "ipds-6";
  const note = { desk, day, text: "Uji akses" };
  const save = (who, value) => adapter.saveAvatar({ token: who, packed: { note: value } });
  await assert.rejects(save(token, note), /Reservasi berubah/);
  await reserve(token, desk);
  await assert.rejects(save(second, note), /Reservasi berubah/);
  for (const change of [{ desk: "tu-2" }, { day: "2000-01-01" }, { text: "x".repeat(49) }]) {
    await assert.rejects(save(token, { ...note, ...change }), /Reservasi berubah/);
  }
  assert.equal(tables.pegawai[1][2], "");
  assert.equal(tables.pegawai[2][2], "");
  await save(token, note);
  const conflict = request("POST", JSON.stringify({ a: "reserve", token: second, desk, ...coords }));
  assert(!conflict.ok && !JSON.stringify(conflict).includes(note.text));
  tables.reservasi.push([...tables.reservasi[1]]);
  await assert.rejects(save(token, note), /Reservasi berubah/);
  assert(!(await adapter.getDesks(second)).desks[desk].a.note);
  assert(!(await adapter.login(token)).avatar.note);
});

test("Catatan lama disaring saat baca dan sesi yang kehilangan akses dibersihkan", async () => {
  const { day, tables } = setup();
  const desk = "teknis-2", viewer = client();
  await reserve(token, desk);
  await viewer.login(second);
  for (const note of [{ desk, day: "2000-01-01", text: "lama" }, { desk: "tu-1", day, text: "lain" }]) {
    tables.pegawai[1][2] = JSON.stringify({ note });
    assert(!(await adapter.login(token)).avatar.note);
    assert(!(await adapter.getDesks(second)).desks[desk].a.note);
  }
  tables.pegawai[1][2] = JSON.stringify({ note: { desk, day, text: "baru" } });
  await viewer.read();
  assert.equal(viewer.desks[desk].a.note.text, "baru");
  tables.pegawai[2][0] = "";
  await viewer.read();
  assert(!viewer.user && !viewer.token && !viewer.desks[desk].a.note);
});

test("Batas JSON profil 400 karakter dan penolakan token tidak mengubah data", async () => {
  const { tables } = setup();
  const sized = (n) => ({ text: "x".repeat(n - JSON.stringify({ text: "" }).length) });
  await adapter.saveAvatar({ token, packed: sized(400) });
  const saved = tables.pegawai[1][2];
  assert.equal(saved.length, 400);
  await assert.rejects(adapter.saveAvatar({ token, packed: sized(401) }), /terlalu besar/);
  await assert.rejects(adapter.saveAvatar({ token: "invalid", packed: {} }), /Token/);
  assert.equal(tables.pegawai[1][2], saved);
});
