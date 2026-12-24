// No real locations, employees, passwords, network or Sheets.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Office } from "../js/network/office.js";
import { layoutLogin } from "../js/network/repository.js";
import { sessionDuration } from "../js/network/session.js";
import { localGas } from "./local-gas.mjs";

const source = readFileSync(process.argv[2] ?? "../backend/fase-5C/Code.gs", "utf8");
const booking = { a: "reserve", token: "contoh-a", desk: "ipds-6", lat: 0, lng: 0 };
const key = "sireja.v2.session";
const post = (gas, data) => gas.request("POST", JSON.stringify(data));
function setup(options) {
  const gas = localGas(source, options);
  const memory = new Map(), actions = [];
  globalThis.document = new EventTarget();
  globalThis.window = new EventTarget();
  globalThis.sessionStorage = {
    setItem: (k, v) => memory.set(k, v),
    getItem: (k) => memory.get(k) ?? null,
    removeItem: (k) => memory.delete(k),
  };
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  globalThis.fetch = async (_, { method = "GET", body }) => {
    actions.push(body ? JSON.parse(body).a : "GET");
    return Response.json(gas.request(method, body));
  };
  return { gas, memory, actions, office: new Office(false, () => {}) };
}

test("Radius inklusif 75 m di kedua sumbu", () => {
  for (const metres of [0, 74.99, 75, 75.01, 100]) {
    for (const axis of ["lat", "lng"]) {
      const gas = localGas(source);
      const value = (axis === "lng" ? -1 : 1) * metres / 6371000 * 180 / Math.PI;
      const result = post(gas, { ...booking, [axis]: value });
      assert.equal(result.ok, metres <= 75, axis + " " + metres);
      assert.equal(gas.tables.reservasi.length, result.ok ? 2 : 1);
      if (!result.ok) assert.match(result.msg, /luar jangkauan/);
    }
  }
});

test("Koordinat tidak lengkap, rusak atau di luar rentang ditolak tanpa menulis", () => {
  const gas = localGas(source);
  for (const value of [undefined, null, "", "0m", " ", [], true, 91, -91, 181, -181]) {
    const reply = post(gas, { ...booking, lat: value });
    assert.equal(reply.ok, false);
    assert.match(reply.msg, /Lokasi tidak valid/);
  }
  assert.match(post(gas, { ...booking, lng: 181 }).msg, /Lokasi tidak valid/);
  assert.equal(gas.tables.reservasi.length, 1);
  assert(post(gas, { ...booking, lat: "0.0", lng: "0" }).ok);
});

test("Jam reservasi WIB termasuk 07.00 dan berakhir sebelum 13.00", () => {
  for (const [time, allowed] of [["06:59:59", false], ["07:00:00", true], ["12:59:59", true], ["13:00:00", false]]) {
    const gas = localGas(source, { time });
    assert.equal(post(gas, booking).ok, allowed);
    assert.equal(gas.tables.reservasi.length, allowed ? 2 : 1);
    if (allowed) assert.equal(gas.tables.reservasi[1][1], time);
  }
});

test("Browser tanpa izin, lokasi, akurasi data atau respons tidak mengirim reservasi", async () => {
  const { office, actions, gas } = setup();
  await office.login(booking.token);
  await office.read();
  const book = () => office.book("reserve", booking.desk);
  await assert.rejects(book(), /tidak tersedia/);
  for (const [code, error] of [[1, /ditolak/], [2, /tidak ditemukan/], [3, /terlalu lama/]]) {
    navigator.geolocation = { getCurrentPosition: (_, fail, options) => {
      assert.equal(options.timeout, 12000);
      assert.equal(options.enableHighAccuracy, true);
      fail({ code });
    } };
    await assert.rejects(book(), error);
    assert(!office.pending && office.ready);
  }
  navigator.geolocation = { getCurrentPosition: (ok) => ok({ coords: { latitude: NaN, longitude: 0 } }) };
  await assert.rejects(book(), /tidak valid/);
  assert(!actions.includes("reserve"));
  assert.equal(gas.tables.reservasi.length, 1);
  office.logout();
});

test("Keluar ketika menunggu GPS membatalkan permintaan sebelum pengiriman", async () => {
  const { office, actions } = setup();
  await office.login(booking.token);
  await office.read();
  let finish;
  navigator.geolocation = { getCurrentPosition: (ok) => { finish = ok; } };
  const pending = office.book("reserve", booking.desk);
  office.logout();
  finish({ coords: { latitude: 0, longitude: 0 } });
  await assert.rejects(pending, /Sesi berubah/);
  assert(!office.pending && !actions.includes("reserve"));
});

test("Sesi dipulihkan tanpa memperpanjang delapan jam dan keluar menghapus token", async () => {
  const { office, memory } = setup();
  const start = Date.now();
  await office.login(booking.token);
  assert.equal(sessionDuration, 28800000);
  assert(office.until >= start + sessionDuration && office.until <= Date.now() + sessionDuration);
  const until = Date.now() + 150000;
  memory.set(key, JSON.stringify({ token: booking.token, until }));
  const next = new Office(false, () => {});
  try {
    await next.start();
    assert.equal(next.until, until);
    assert.equal(next.user.id, "pegawai-a");
    assert.equal(JSON.parse(memory.get(key)).until, until);
    next.logout();
    assert(!memory.has(key) && !next.token && !next.user);
  } finally {
    next.unsubscribe?.();
    office.logout();
  }
});

test("Sesi kedaluwarsa, rusak, terlalu panjang atau dicabut tidak dipulihkan", async () => {
  const now = Date.now();
  for (const saved of ["{", "null", ...[now, now - 1, now + 2 * sessionDuration, "bad"].map(
    until => JSON.stringify({ token: booking.token, until })),
    JSON.stringify({ token: "dicabut", until: now + 60000 })]) {
    const { office, memory, actions } = setup();
    memory.set(key, saved);
    try {
      await office.start();
      assert(office.ready && !office.user && !memory.has(key));
      assert.deepEqual(actions, saved.includes("dicabut") ? ["login", "GET"] : ["GET"]);
    } finally {
      office.unsubscribe?.();
    }
  }
});

test("Sesi habis menutup profil dan mencegah pemesanan tanpa menunggu polling", async () => {
  const { office, actions, memory } = setup();
  await office.login(booking.token, Date.now() + 60);
  await office.read();
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert(!office.user && !office.token && !office.canReadNotes && !memory.has(key));
  await assert.rejects(office.book("reserve", booking.desk), /masuk kembali/);
  await assert.rejects(office.saveAvatar({}), /masuk kembali/);
  assert.deepEqual(actions, ["login", "desks"]);
});

test("Akses admin memerlukan properti dan kredensial terpisah dari token pegawai", async () => {
  const properties = {};
  const { gas, office, memory } = setup({ properties });
  await office.login(booking.token);
  const saved = memory.get(key);
  await assert.rejects(layoutLogin("admin", "contoh"), /SIREJA_ADMIN_PASSWORD/);
  properties.SIREJA_ADMIN_PASSWORD = "uji-lokal";
  await assert.rejects(layoutLogin("admin", booking.token), /salah/);
  await layoutLogin("admin", properties.SIREJA_ADMIN_PASSWORD);
  properties.SIREJA_ADMIN_USERNAME = "pengelola";
  await assert.rejects(layoutLogin("admin", properties.SIREJA_ADMIN_PASSWORD), /salah/);
  await layoutLogin("pengelola", properties.SIREJA_ADMIN_PASSWORD);
  assert.equal(saved, memory.get(key));
  assert.equal(gas.tables.reservasi.length, 1);
  assert(!JSON.stringify(gas.tables).includes(properties.SIREJA_ADMIN_PASSWORD));
  office.logout();
});
