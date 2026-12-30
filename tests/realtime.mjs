import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createPlan } from "../js/systems/plan.js";
import { createEvents } from "../js/events.js";
import { Office, today } from "../js/network/office.js";
import { disabledVoice, sharedZone, simulate } from "../contracts/realtime.js";
import { interpolate, peerSeat } from "../js/scenes/PeerActor.js";
import { validPosition } from "../js/network/position.js";

const deny = () => assert.fail("Tidak boleh membuka koneksi atau perangkat");
globalThis.fetch = deny;
globalThis.WebSocket = class { constructor() { deny(); } };
Object.defineProperty(globalThis, "navigator", { value: { mediaDevices: { getUserMedia: deny, getDisplayMedia: deny } } });
const json = name => JSON.parse(readFileSync(new URL("../maps/" + name + ".json", import.meta.url)));
const plans = [1, 2].map(n => createPlan(json("lantai" + n), n, json("colliders")));
const bus = createEvents();
const office = new Office(true, () => bus.emit("office:changed"));
const day = today();
let changes = 0, requests = 0, reading;
const stop = bus.on({
  "realtime:desk:changed": () => { reading = office.read(); },
  "office:changed": () => { changes++; },
  "realtime:talk:request": () => { requests++; },
  "realtime:position": p => { p.x = -1; },
});
const send = m => simulate(bus, m, plans, day, "guest-b");
const desk = { type: "desk:changed", day, deskId: "teknis-1" };
assert(send(desk));
await reading;
assert.equal(changes, 1);
assert.equal(office.desks["teknis-1"], undefined);
assert(!send({ ...desk, day: "1999-01-01" }));
assert(!send({ ...desk, deskId: "teknis-25" }));
assert(!send({ ...desk, token: "test" }));
assert(send({ type: "presence", peer: "guest-a", online: true }));
const talk = { type: "talk:request", peer: "guest-a", recipient: "guest-b" };
assert(!send({ ...talk, recipient: "guest-c" }));
assert(!send({ ...talk, peer: "guest-b" }));
assert(send(talk));
assert.equal(requests, 1);
for (const plan of plans) {
  const position = { type: "position", floor: plan.floor, peer: "guest-a", ...plan.start };
  assert(send(position));
  assert.equal(position.x, plan.start.x);
  assert(!send({ ...position, x: NaN }));
  assert(!send({ ...position, floor: 3 }));
  assert(!send({ ...position, x: 0, y: 0 }));
  assert(send({ ...position, type: "cursor", x: 0, y: 0 }));
  assert(!send({ ...position, type: "cursor", x: plan.width }));
}
stop();
send(talk);
assert.equal(requests, 1);
assert.equal(changes, 1);

const map = plans[0];
const point = { type: "position", floor: 1, x: 1088, y: 1200, row: 2, seat: null };
const remote = { ...point, peer: "demo-a" };
assert(validPosition(point));
assert(!validPosition(remote));
assert(send(remote));
assert(!send({ ...remote, token: "test" }));
assert(!send({ ...remote, row: 4 }));
assert(!send({ ...remote, seat: [1400, 1176] }));
assert(!send({ ...remote, x: 1410, y: 1176 }));
const end = { x: 1108, y: 1200 };
assert.deepEqual(interpolate(map, point, end, 50), { x: 1098, y: 1200 });
assert.equal(interpolate(map, point, end, 100), end);
assert.equal(interpolate({ clear: x => x < 1095 || x > 1105 }, point, end, 50), end);
const far = { x: 1200, y: 1200 };
assert.equal(interpolate(map, point, far, 25), far);
const sofa = { ...remote, x: 1410, y: 1210, row: 0, seat: [1410, 1176] };
assert(send(sofa));
assert(peerSeat(map, office, sofa).lounge);
assert(!peerSeat(map, office, { ...sofa, row: 2 }));
const deskPose = { ...remote, ...map.desks[0].seat, seat: "desk" };
assert(!peerSeat(map, office, deskPose));
const assigned = { ready: true, desks: { [map.desks[0].id]: { id: "sync-a" } } };
assert.equal(peerSeat(map, assigned, deskPose), map.desks[0]);
assert(!peerSeat(map, assigned, { ...deskPose, peer: "demo-b" }));

// Assign roles only in the test fixture. Do not designate a real office meeting room.
const room = plans[1].rooms.find(r => r.name === "Teknis");
const zone = { id: "test-room", type: "proximity", floor: 2, polygon: room.poly };
const a = { floor: 2, ...plans[1].desks.find(d => d.id === "teknis-1").seat };
const b = { ...a, x: a.x - 8 };
assert.equal(sharedZone([zone], a, b, 8), zone.id);
assert.equal(sharedZone([zone], a, b, 7), null);
assert.equal(sharedZone([zone], a, { ...b, floor: 1 }, 8), null);
const meeting = { ...zone, type: "meeting" };
assert.equal(sharedZone([meeting], a, b, 1), zone.id);
const quiet = { ...zone, type: "quiet" };
assert.equal(sharedZone([quiet], a, b, 8), null);
assert.equal(sharedZone([quiet, meeting], a, b, 8), null);
assert.equal(await disabledVoice.joinRoom(meeting), false);
assert.equal(await disabledVoice.toggleMic(true), false);
assert.equal(await disabledVoice.shareScreen(true), false);
await disabledVoice.leaveRoom();
console.log("Pesan lokal, batas zona, penerima dan layanan suara nonaktif lolos.");
