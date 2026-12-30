import { DurableObject } from "cloudflare:workers";
import { validPosition } from "../../js/network/position.js";

const mode = "local-demo";
const schema = 2;
const site = "http://127.0.0.1:3000";
const cors = { "Access-Control-Allow-Origin": site, Vary: "Origin" };
const leaseMs = 75000;
const peers = ["demo-a", "demo-b"];
const dayWIB = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
const desks = new Set(["pelayanan", "pengaduan"]);
for (const [name, count] of Object.entries({ ipds: 6, pengolahan: 9, teknis: 24, tu: 7 })) {
  for (let i = 1; i <= count; i++) desks.add(name + "-" + i);
}

// One fixed object for the synthetic office. The client cannot select or create rooms.
export class OfficeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL)");
    sql.exec("INSERT INTO metadata (id, version) VALUES (1, 1) ON CONFLICT (id) DO NOTHING");
    if (this.checkStorage() === 1) {
      ctx.storage.transactionSync(() => {
        sql.exec("CREATE TABLE demo_desks (desk TEXT PRIMARY KEY, actor TEXT UNIQUE NOT NULL, day TEXT NOT NULL)");
        sql.exec("UPDATE metadata SET version = 2 WHERE id = 1");
      });
    }
  }

  checkStorage() {
    return this.ctx.storage.sql.exec("SELECT version FROM metadata WHERE id = 1").one().version;
  }

  fetch() {
    if (this.checkStorage() !== schema) return reply(503, unavailable);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  // Each visible, signed-in window owns one lease. No attendance history is written to SQLite.
  members() {
    return this.ctx.getWebSockets().filter(ws => ws.readyState === 1 && ws.deserializeAttachment()?.peer);
  }

  presence(socket, peer, online) {
    try { socket.send(JSON.stringify({ type: "presence", peer, online })); }
    catch { /* A closing socket will be removed by the runtime. */ }
  }

  // A new listener also sees stationary peers. Never replay a position back to its owner.
  latest(peer, sockets) {
    return sockets.map(ws => ws.deserializeAttachment())
      .filter(s => s.peer === peer && s.position).sort((a, b) => b.sentAt - a.sentAt)[0]?.position;
  }

  move(socket, session, data) {
    let position;
    try { position = JSON.parse(data); } catch { return false; }
    if (!validPosition(position) || session.expires <= Date.now()) return false;
    // Allow a small network burst while bounding sustained updates per socket.
    const now = Date.now();
    const budget = Math.min(3, (session.budget ?? 3) + (now - (session.sentAt ?? now)) / 100);
    if (budget < 1) return false;
    const frame = JSON.stringify({ ...position, peer: session.peer });
    socket.serializeAttachment({ ...session, position: frame, sentAt: now, budget: budget - 1 });
    for (const ws of this.members()) {
      if (ws.deserializeAttachment().peer === session.peer) continue;
      try { ws.send(frame); } catch { /* The roster handles disconnections. */ }
    }
    return true;
  }

  leave(socket) {
    const peer = socket.deserializeAttachment()?.peer;
    if (!peer) return;
    if (socket.readyState === 1) socket.serializeAttachment(null);
    const others = this.members().filter(ws => ws !== socket);
    const remaining = others.some(ws => ws.deserializeAttachment().peer === peer);
    const fallback = remaining && this.latest(peer, others);
    for (const ws of others) {
      if (!remaining) this.presence(ws, peer, false);
      else if (fallback && ws.deserializeAttachment().peer !== peer) ws.send(fallback);
    }
  }

  async webSocketMessage(socket, data) {
    const session = socket.deserializeAttachment();
    const current = session?.peer;
    if (data === "leave") return this.leave(socket);
    const join = data === "join:a" || data === "join:b";
    if (current ? data !== "renew" : !join) {
      if (current && typeof data === "string" && data.length <= 180 && this.move(socket, session, data)) return;
      this.leave(socket);
      return socket.close(1008, "invalid command");
    }
    const peer = current || "demo-" + data.slice(-1);
    const others = this.members().filter(ws => ws !== socket);
    const online = new Set(others.map(ws => ws.deserializeAttachment().peer));
    const expires = Date.now() + leaseMs;
    socket.serializeAttachment({ ...session, peer, expires });
    // Send the caller's confirmation last so its initial roster is complete.
    const other = peers.find(id => id !== peer);
    this.presence(socket, other, online.has(other));
    this.presence(socket, peer, true);
    if (!current) {
      const position = this.latest(other, others);
      if (position) socket.send(position);
    }
    if (!current && !online.has(peer)) {
      for (const ws of others) this.presence(ws, peer, true);
    }
    if (!current && await this.ctx.storage.getAlarm() === null)
      await this.ctx.storage.setAlarm(expires);
  }

  async alarm() {
    let next = Infinity;
    for (const ws of this.members()) {
      const { expires } = ws.deserializeAttachment();
      if (expires > Date.now()) next = Math.min(next, expires);
      else {
        this.leave(ws);
        ws.close(4000, "presence expired");
      }
    }
    if (Number.isFinite(next)) await this.ctx.storage.setAlarm(next);
  }

  webSocketError(socket) {
    this.leave(socket);
  }

  webSocketClose(socket) {
    this.leave(socket);
    socket.close(1000);
  }

  desksForToday(change) {
    if (this.checkStorage() !== schema) return reply(503, unavailable, cors);
    const day = dayWIB.format(new Date());
    const sql = this.ctx.storage.sql;
    if (change) {
      const { action, actor, deskId } = change;
      if (change.day !== day) return reply(409, { error: "day_changed" }, cors);
      // No await between checking the day, claiming a seat and reading back the result.
      sql.exec("DELETE FROM demo_desks WHERE day <> ?", day);
      const result = action === "reserve"
        ? sql.exec("INSERT INTO demo_desks VALUES (?, ?, ?) ON CONFLICT DO NOTHING", deskId, actor, day)
        : sql.exec("DELETE FROM demo_desks WHERE desk = ? AND actor = ?", deskId, actor);
      if (!result.rowsWritten) return reply(409, { error: "conflict" }, cors);
      const event = JSON.stringify({ type: "desk:changed", deskId, day });
      for (const socket of this.ctx.getWebSockets()) {
        try { socket.send(event); } catch { /* A closed listener cannot undo a reservation. */ }
      }
    }
    const rows = sql.exec("SELECT desk, actor FROM demo_desks WHERE day = ?", day).toArray();
    return reply(200, { tgl: day, desks: Object.fromEntries(rows.map(r => [r.desk, r.actor])) }, cors);
  }
}

const unavailable = { mode, status: "unavailable" };

function reply(status, body, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function demo(request, env, path) {
  const headers = request.headers;
  if (headers.get("Origin") !== site || headers.has("Authorization"))
    return reply(403, { error: "local_only" });
  const upgrade = headers.get("Upgrade")?.toLowerCase();
  if (new URL(request.url).search || (path === "/ws" ? upgrade !== "websocket" : upgrade !== undefined))
    return reply(400, { error: "invalid_request" }, cors);
  let change;
  if (path === "/desks" && request.method === "POST") {
    try {
      const length = Number(headers.get("Content-Length"));
      if (headers.get("Content-Type")?.split(";")[0] !== "text/plain" || !(length > 0 && length <= 256))
        throw Error();
      change = await request.json();
      if (Object.keys(change).length !== 4 || !["a", "b"].includes(change.actor) ||
          !["reserve", "cancel"].includes(change.action) || !desks.has(change.deskId) ||
          typeof change.day !== "string") throw Error();
    } catch {
      return reply(400, { error: "invalid_change" }, cors);
    }
  } else if (request.method !== "GET") {
    return reply(405, { error: "method_not_allowed" }, { ...cors, Allow: path === "/ws" ? "GET" : "GET, POST" });
  }
  const room = env.OFFICE.getByName("sireja-local-demo");
  return path === "/ws" ? room.fetch(request) : room.desksForToday(change);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (env.SIREJA_MODE !== mode || !["127.0.0.1", "localhost"].includes(url.hostname))
      return reply(403, { error: "local_only" });
    if (url.pathname === "/ws" || url.pathname === "/desks") {
      try {
        return await demo(request, env, url.pathname);
      } catch {
        return reply(503, unavailable, cors);
      }
    }
    if (url.pathname !== "/health" && url.pathname !== "/ready")
      return reply(404, { error: "not_found" });
    if (request.method !== "GET")
      return reply(405, { error: "method_not_allowed" }, { Allow: "GET" });
    if (url.search || request.headers.has("Upgrade") || request.headers.has("Authorization"))
      return reply(400, { error: "invalid_probe" });
    if (url.pathname === "/health") return reply(200, { mode, status: "ok" });

    try {
      const room = env.OFFICE.getByName("sireja-local-demo");
      if (await room.checkStorage() === schema) {
        return reply(200, { mode, status: "ready", schema });
      }
    } catch {
      // Binding and storage errors must not expose runtime details.
    }
    return reply(503, unavailable);
  },
};
