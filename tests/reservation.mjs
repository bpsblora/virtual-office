import assert from "node:assert/strict";
import { deskState } from "../js/reservation.js";
import { Office } from "../js/network/office.js";

globalThis.fetch = async () => assert.fail("Simulasi tidak boleh mengakses jaringan.");
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null } });
const office = new Office(true, () => {});
const a = { id: "ipds-1" },
  b = { id: "ipds-2" },
  other = { id: "ipds-3" };
const action = (desk) => deskState(office, desk).action;
assert.equal(action(a), "read");
await office.read();
assert.equal(action(a), "login");
assert.equal(action(other), "find");
await office.login("");
assert.equal(action(a), "reserve");
assert(!office.mine);
await office.book("reserve", a.id);
assert.equal(action(a), "cancel");
assert.equal(action(b), "mine");
assert.equal(deskState(office, a).tone, "mine");
await office.book("cancel", a.id);
assert.equal(action(b), "reserve");
office.logout();
assert.equal(action(a), "login");

const api = new Office(false, () => {});
const abort = new AbortController();
let accept;
globalThis.fetch = async () =>
  new Promise((resolve) => {
    accept = resolve;
  });
const attempting = api.login("test", undefined, abort.signal);
abort.abort();
accept(Response.json({ ok: true, nama: "Uji", id: "test" }));
await attempting;
assert(!api.user);
assert(!api.token);
console.log("Status tamu, pilihan sebelum login, meja lain, pembatalan dan login yang dihentikan lolos.");
