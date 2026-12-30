import { inside } from "../js/systems/plan.js";
import { validPosition } from "../js/network/position.js";

// Reference contract for local tests. Intentionally excluded from the public site.
/**
 * @typedef {1|2} Floor
 * @typedef {{id:string, floor:Floor, type:"meeting"|"proximity"|"quiet", polygon:number[][]}} Zone
 * @typedef {{type:"presence", peer:string, online:boolean}
 *   | {type:"position"|"cursor", peer:string, floor:Floor, x:number, y:number}
 *   | {type:"position", peer:string, floor:Floor, x:number, y:number, row:number, seat:null|"desk"|[number,number]}
 *   | {type:"desk:changed", deskId:string, day:string}
 *   | {type:"talk:request", peer:string, recipient:string}} RealtimeMessage
 * @typedef {{joinRoom:(zone:Zone)=>Promise<boolean>, leaveRoom:()=>Promise<void>,
 *   toggleMic:(enabled:boolean)=>Promise<boolean>, shareScreen:(enabled:boolean)=>Promise<boolean>}} VoiceCallService
 */

// Allow only known fields. No spreading raw office objects, GAS session or profile data.
const peer = value => typeof value === "string" && /^[a-z0-9_-]{1,48}$/i.test(value);
function shape(message, ...keys) {
  return Object.keys(message).length === keys.length + 1 &&
    ["type", ...keys].every(k => Object.hasOwn(message, k));
}

export function validMessage(message, plans, day) {
  if (!message || typeof message !== "object") return false;
  const m = message;
  switch (m.type) {
    case "presence":
      return shape(m, "peer", "online") && peer(m.peer) && typeof m.online === "boolean";
    case "cursor":
    case "position": {
      const plan = plans.find(p => p.floor === m.floor);
      return (shape(m, "peer", "floor", "x", "y") || (m.type === "position" && validPosition(m, true))) &&
        peer(m.peer) && !!plan &&
        Number.isFinite(m.x) && Number.isFinite(m.y) &&
        m.x >= 0 && m.x < plan.width && m.y >= 0 && m.y < plan.height &&
        (m.type === "cursor" || plan.clear(m.x, m.y));
    }
    case "desk:changed":
      return shape(m, "deskId", "day") && m.day === day &&
        plans.some(p => p.desks.some(d => d.id === m.deskId));
    case "talk:request":
      return shape(m, "peer", "recipient") && peer(m.peer) && peer(m.recipient) && m.peer !== m.recipient;
    default:
      return false;
  }
}

// Only the designated demo consumer sees a talk request. Position and cursor
// events never call Office.apply or replace the active character's route.
export function simulate(bus, message, plans, day, recipient) {
  if (!validMessage(message, plans, day)) return false;
  if (message.type === "talk:request" && message.recipient !== recipient) return false;
  bus.emit("realtime:" + message.type, structuredClone(message));
  return true;
}

// Coordinates are world pixels, independent of the screen zoom. Zone data is
// supplied by the test or a future layout, never inferred from employee names.
function contains(zone, point) {
  return point.floor === zone.floor && inside(point.x, point.y, zone.polygon);
}

export function sharedZone(zones, a, b, maxDistance) {
  // Ambiguous overlaps and quiet zones are ineligible. A match never implies consent.
  const here = zones.filter(z => contains(z, a));
  const there = zones.filter(z => contains(z, b));
  if (here.length !== 1 || there.length !== 1 || here[0] !== there[0]) return null;
  const zone = here[0];
  if (zone.type === "meeting") return zone.id;
  if (zone.type === "proximity" && Math.hypot(a.x - b.x, a.y - b.y) <= maxDistance) return zone.id;
  return null;
}

/** @type {VoiceCallService} */
export const disabledVoice = Object.freeze({
  async joinRoom() { return false; },
  async leaveRoom() {},
  async toggleMic() { return false; },
  async shareScreen() { return false; },
});
