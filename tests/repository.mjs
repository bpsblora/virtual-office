import assert from "node:assert/strict";
import { createEvents } from "../js/events.js";
import { GasSheetsAdapter, MockAdapter, today } from "../js/network/repository.js";
import { Office } from "../js/network/office.js";
import { syncDemo } from "../js/network/sync.js";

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

// No live network. A frame can only invalidate a known desk for the current WIB day.
const site = "http://127.0.0.1:3000";
const params = new URLSearchParams("demo&sync=b");
assert.equal(syncDemo(params, "https://example.invalid"), undefined);
assert.equal(syncDemo(new URLSearchParams("demo"), site), undefined);
assert.equal(syncDemo(new URLSearchParams("sync=b"), site), undefined);
const sockets = [];
globalThis.WebSocket = class {
  constructor(url) {
    assert.equal(url, "ws://127.0.0.1:8787/ws");
    this.commands = [];
    this.readyState = 1;
    sockets.push(this);
  }
  send(command) { this.commands.push(command); }
  close() { this.closed = true; this.readyState = 3; this.onclose(); }
};
const shared = syncDemo(params, site, "pria", [{ desks: [{ id: "tu-1" }] }], () => {});
Object.defineProperty(globalThis, "localStorage", { value: { getItem: () => null } });
let snapshots = 0, finish;
shared.getDesks = async () => {
  snapshots++;
  return { tgl: today(), desks: {} };
};
const secondOffice = new Office(true, () => {}, "pria", shared);
await secondOffice.start();
const [socket] = sockets;
socket.onopen();
const frame = { type: "desk:changed", day: today(), deskId: "tu-1" };
const emit = payload => socket.onmessage({ data: JSON.stringify(payload) });
for (const bad of [{ day: "2000-01-01" }, { deskId: "tu-99" }, { id: "me" }, { type: "unknown" }])
  emit({ ...frame, ...bad });
socket.onmessage({ data: "{" });
const waitBatch = () => new Promise(resolve => setTimeout(resolve, 100));
await waitBatch();
assert.equal(snapshots, 2);
const here = { type: "presence", peer: "demo-a", online: true };
emit(here);
assert.equal(shared.present.size, 0);
assert.deepEqual(socket.commands, []);
await secondOffice.login("");
assert.equal(secondOffice.canReadNotes, false);
assert.deepEqual(socket.commands, ["join:b"]);
for (const invalid of [{ peer: "employee" }, { online: "true" }, { deskId: "tu-1" }])
  emit({ ...here, ...invalid });
assert.equal(shared.present.size, 0);
emit(here);
emit(here);
emit({ ...here, peer: "demo-b" });
assert.equal(shared.present.size, 2);
const map = { floor: 1, clear: () => true };
const hereA = { type: "position", peer: "demo-a", floor: 1, x: 1088, y: 1200, row: 0, seat: null };
emit(hereA);
emit({ ...hereA, peer: "demo-b" });
emit({ ...hereA, floor: 3 });
assert.deepEqual(shared.remote, hereA);
const point = { x: 1184, y: 1200 };
shared.publish(map, point, 0, null, 0);
shared.publish(map, { ...point, x: 1188 }, 2, null, 50);
assert.equal(socket.commands.length, 2);
shared.publish(map, { ...point, x: 1192 }, 2, null, 100);
shared.publish(map, { ...point, x: 1192 }, 2, null, 300);
shared.publish({ ...map, clear: () => false }, point, 0, null, 500);
assert.equal(socket.commands.length, 3);
assert.deepEqual(JSON.parse(socket.commands[2]), { type: "position", floor: 1, x: 1192, y: 1200, row: 2, seat: null });
assert.equal(secondOffice.mine, undefined);
assert.equal(snapshots, 2);
shared.createReservation = () => new Promise(resolve => { finish = resolve; });
const booking = secondOffice.book("reserve", "tu-1");
emit(frame);
emit(frame);
emit({ ...here, online: false });
assert.equal(shared.remote, null);
assert.deepEqual([...shared.present], ["demo-b"]);
await waitBatch();
assert.equal(snapshots, 2);
assert.equal(secondOffice.mine, undefined);
finish({ tgl: today(), desks: { "tu-1": { id: "sync-b" } } });
await booking;
assert.equal(snapshots, 3);
assert.equal(secondOffice.mine, undefined);
visibility(true);
assert(socket.closed);
assert.equal(shared.present.size, 0);
visibility(false);
assert.equal(sockets.length, 2);
sockets[1].onopen();
assert.deepEqual(sockets[1].commands, ["join:b"]);
const resumed = snapshots;
emit(frame);
emit(here);
assert.equal(shared.present.size, 0);
await waitBatch();
assert.equal(snapshots, resumed);
sockets[1].onmessage({ data: JSON.stringify(here) });
assert(shared.present.has("demo-a"));
secondOffice.logout();
assert.equal(shared.present.size, 0);
assert.deepEqual(sockets[1].commands, ["join:b", "leave"]);
secondOffice.unsubscribe();
assert(sockets[1].closed);
assert.equal(timers.size, 0);
console.log("Event, polling, kontrak GAS, respons terlambat dan penyegaran WebSocket lolos.");
