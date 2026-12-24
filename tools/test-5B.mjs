// Run explicitly from the project root. Only use a trusted local copy of Code.gs.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Office } from "../js/network/office.js";
import { GasSheetsAdapter } from "../js/network/repository.js";
import { normalizeAvatar, noteFor } from "../js/profile/model.js";
import { localGas } from "./local-gas.mjs";

const source = readFileSync(process.argv[2] ?? "../backend/fase-5A.1/Code.gs", "utf8");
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

test("Profil, catatan dan status tersimpan lalu terbaca ulang oleh pemilik dan klien lain", async (t) => {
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
  const snapshot = await adapter.getDesks();
  assert.deepEqual(normalizeAvatar(snapshot.desks[desk].a), profile);
  assert(!JSON.stringify(snapshot).includes(token));
  user.logout();
  await user.login(token);
  assert.deepEqual(user.avatar, profile);
  assert.equal(noteFor(user.avatar, desk, day), note.text);
  await user.book("cancel", desk);
  await user.book("reserve", "ipds-6");
  assert.equal(noteFor(user.avatar, user.mine, day), "");
  const moved = (await adapter.getDesks()).desks[user.mine].a;
  assert.equal(noteFor(moved, user.mine, day), "");
  if (moved.note?.text === note.text) {
    t.diagnostic("Perhatian: GET tanpa token masih menyertakan catatan meja lama setelah pindah meja.");
  }
  await assert.rejects(user.saveAvatar(profile), /Reservasi berubah/);
  assert.equal(tables.pegawai[1][2], saved);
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
