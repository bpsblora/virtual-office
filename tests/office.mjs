// Only simulated responses. Block every fetch until the local stub below is installed.
import assert from "node:assert/strict";
import { Office } from "../js/network/office.js";
globalThis.fetch = async () => assert.fail("Simulasi mencoba mengakses jaringan");
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null } });
const demo = new Office(true, () => {});
await demo.read();
await demo.login("");
await demo.book("reserve", "ipds-1");
assert.equal(demo.mine, "ipds-1");
await assert.rejects(demo.book("reserve", "ipds-2"));
await assert.rejects(demo.book("cancel", "ipds-3"));
await demo.book("cancel", "ipds-1");
assert.equal(demo.mine, undefined);
demo.logout();

const session = new Map();
globalThis.sessionStorage = { setItem: (k, v) => session.set(k, v), removeItem: (k) => session.delete(k) };
Object.defineProperty(globalThis, "navigator", {
  value: {
    geolocation: {
      getCurrentPosition: (accept) => accept({ coords: { latitude: 1, longitude: 2 } }),
    },
  },
});
const tgl = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
let stale = false,
  conflict = false;
const desks = {};
const requests = [];
globalThis.fetch = async (_, options) => {
  const data = JSON.parse(options.body || "{}");
  requests.push(data);
  let output;
  if (data.a) {
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "text/plain");
    if (data.token !== "test") return Response.json({ ok: false, msg: "Token tidak ditemukan" });
  }
  if (data.a === "login") output = { ok: true, id: "local", nama: "Uji" };
  if (data.a === "reserve") {
    assert.deepEqual([data.lat, data.lng], [1, 2]);
    desks[data.desk] = { id: conflict ? "other" : "local", n: conflict ? "Rekan" : "Uji" };
    if (conflict) output = { ok: false, msg: "Sudah dipesan" };
  }
  if (data.a === "cancel") delete desks[data.desk];
  return Response.json(output || { ok: true, tgl: stale ? "1999-01-01" : tgl, desks });
};
const api = new Office(false, () => {});
await api.read();
assert(api.ready);
await assert.rejects(api.login("invalid"), /tidak ditemukan/);
await api.login("test");
const first = api.book("reserve", "tu-1");
await assert.rejects(api.book("reserve", "tu-2"));
await first;
assert.equal(requests.filter((r) => r.a === "reserve").length, 1);
assert.equal(api.mine, "tu-1");
await api.book("cancel", "tu-1");
conflict = true;
await assert.rejects(api.book("reserve", "tu-1"), /Sudah dipesan/);
await api.read();
assert.equal(api.mine, undefined);
assert.equal(api.desks["tu-1"].id, "other");
stale = true;
await api.read();
assert.equal(api.ready, false);
await assert.rejects(api.book("reserve", "tu-2"));
api.logout();
assert.equal(session.size, 0);
console.log("Simulasi, login, reservasi, permintaan ganda, pembatalan, konflik, tanggal dan logout lolos.");
