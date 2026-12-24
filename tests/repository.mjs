import assert from "node:assert/strict";
import { createEvents } from "../js/events.js";
import { GasSheetsAdapter, MockAdapter, today } from "../js/network/repository.js";
import { Office } from "../js/network/office.js";

const events = createEvents();
let calls = 0;
const off = events.on({ "desk:visit": id => { assert.equal(id, "tu-1"); calls++; } });
events.emit("desk:visit", "tu-1");
off();
events.emit("desk:visit", "tu-2");
assert.equal(calls, 1);

globalThis.document = new EventTarget();
globalThis.window = new EventTarget();
const timers = new Set();
globalThis.setInterval = (fn, ms) => {
  assert.equal(ms, 30000);
  const timer = { fn };
  timers.add(timer);
  return timer;
};
globalThis.clearInterval = timer => timers.delete(timer);
let reads = 0;
const mock = new MockAdapter("pria");
const stop = mock.subscribeUpdates(() => reads++);
const visibility = hidden => {
  document.hidden = hidden;
  document.dispatchEvent(new Event("visibilitychange"));
};
assert.equal(timers.size, 1);
visibility(true);
window.dispatchEvent(new Event("online"));
assert.equal(timers.size, 0);
assert.equal(reads, 0);
visibility(false);
assert.equal(reads, 1);
assert.equal(timers.size, 1);
for (const type of ["pagehide", "pageshow"]) {
  window.dispatchEvent(Object.assign(new Event(type), { persisted: true }));
  assert.equal(timers.size, type === "pagehide" ? 0 : 1);
}
window.dispatchEvent(new Event("pagehide"));
stop();
visibility(false);
assert.equal(timers.size, 0);
assert.equal(reads, 2);

// The real adapter must never pass UI-only fields or personal metadata to GAS.
const sent = [];
globalThis.fetch = async (_, opts) => {
  sent.push(JSON.parse(opts.body));
  return Response.json({ ok: true, tgl: today(), desks: {} });
};
const gas = new GasSheetsAdapter();
const data = { token: "test", desk: "tu-1", coords: { lat: 1, lng: 2 }, user: {}, avatar: {} };
await gas.createReservation(data);
await gas.cancelReservation(data);
assert.deepEqual(sent, [
  { a: "reserve", token: "test", desk: "tu-1", lat: 1, lng: 2 },
  { a: "cancel", token: "test", desk: "tu-1" },
]);

// Responses arriving out of order cannot roll the store back.
const queue = [];
mock.getDesks = () => new Promise(resolve => queue.push(resolve));
const office = new Office(true, () => {}, "pria", mock);
const first = office.read(), second = office.read();
queue[1]({ tgl: today(), desks: { "tu-1": { id: "new" } } });
await second;
queue[0]({ tgl: today(), desks: {} });
await first;
assert.equal(office.desks["tu-1"].id, "new");
console.log("Event, polling, kontrak GAS dan respons terlambat lolos.");
