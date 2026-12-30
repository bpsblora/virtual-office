import { MockAdapter, today } from "./repository.js";
import { validPosition } from "./position.js";

const worker = "127.0.0.1:8787";

export function syncDemo(params, origin, model, plans, notify) {
  const actor = params.get("sync");
  if (origin !== "http://127.0.0.1:3000" || !params.has("demo") || !["a", "b"].includes(actor)) return;
  const ids = new Set(plans.flatMap(p => p.desks.map(d => d.id)));
  return new SharedDemo(model, actor, ids, notify);
}

// Demo peers share desk assignments, presence and movement without personal profiles.
class SharedDemo extends MockAdapter {
  constructor(model, actor, ids, notify) {
    super(model);
    this.syncActor = actor;
    this.peer = "demo-" + actor;
    this.other = actor === "a" ? "demo-b" : "demo-a";
    this.present = new Set();
    this.name = "Demo " + actor.toUpperCase();
    this.key += ".sync." + actor;
    this.ids = ids;
    this.notify = notify;
  }

  setSignedIn(value) {
    if (!!this.signedIn === value) return;
    this.signedIn = value;
    this.updateSession?.();
  }

  async login() {
    const { avatar } = await super.login();
    return { nama: this.name, id: "sync-" + this.syncActor, avatar };
  }

  getDesks() { return this.snapshot(); }
  createReservation({ desk }) { return this.snapshot("reserve", desk); }
  cancelReservation({ desk }) { return this.snapshot("cancel", desk); }

  publish(map, point, row, seated, now) {
    if (!this.present.has(this.peer) || now < this.nextMove || !this.sendMove) return;
    const previous = this.lastMove;
    if (previous && previous.floor === map.floor && previous.x === point.x && previous.y === point.y &&
        previous.row === row && previous.seated === seated) return;
    const seat = seated?.lounge ? [seated.x, seated.y] : seated ? "desk" : null;
    const { x, y } = point;
    const frame = { type: "position", floor: map.floor, x, y, row, seat };
    if (!validPosition(frame) || !map.clear(x, y)) return;
    if (this.sendMove(JSON.stringify(frame))) {
      this.lastMove = { floor: map.floor, x, y, row, seated };
      this.nextMove = now + 100;
    }
  }

  async snapshot(action, deskId) {
    const options = {
      cache: "no-store", credentials: "omit", redirect: "error",
      referrerPolicy: "no-referrer", signal: AbortSignal.timeout(5000),
    };
    if (action) {
      options.method = "POST";
      options.body = JSON.stringify({ action, deskId, day: today(), actor: this.syncActor });
    }
    const response = await fetch("http://" + worker + "/desks", options);
    if (response.status === 409) throw Error("Status meja sudah berubah. Periksa kembali pilihan Anda.");
    if (!response.ok) throw Error("Worker simulasi lokal tidak tersedia.");
    const { tgl, desks } = await response.json();
    const result = {};
    for (const [id, actor] of Object.entries(desks)) {
      if (!this.ids.has(id) || !["a", "b"].includes(actor)) throw Error("Data simulasi tidak valid.");
      result[id] = { id: "sync-" + actor, n: "Demo " + actor.toUpperCase() };
    }
    return { tgl, desks: result };
  }

  subscribeUpdates(refresh) {
    let socket, retry, batch, timeout, delay = 1000, active = false;
    let renew, expiry;
    const clearPresence = () => {
      clearTimeout(renew);
      clearTimeout(expiry);
      this.present.clear();
      this.remote = this.lastMove = null;
      this.nextMove = 0;
    };
    const scheduleRenewal = ws => {
      clearTimeout(renew);
      clearTimeout(expiry);
      renew = setTimeout(() => {
        if (ws === socket && ws.readyState === 1 && this.signedIn) ws.send("renew");
      }, 30000);
      expiry = setTimeout(() => {
        if (ws !== socket) return;
        socket = undefined;
        ws.close(4000, "presence timeout");
        retryLater();
      }, 65000);
    };
    this.sendMove = wire => {
      if (!this.signedIn || socket?.readyState !== 1 || socket.bufferedAmount > 2048) return false;
      socket.send(wire);
      return true;
    };
    this.updateSession = () => {
      clearPresence();
      if (!this.connected || socket?.readyState !== 1) return;
      socket.send(this.signedIn ? "join:" + this.syncActor : "leave");
      if (this.signedIn) scheduleRenewal(socket);
    };
    const status = connected => {
      this.connected = connected;
      if (!connected) clearPresence();
      else if (this.signedIn) this.updateSession();
      this.notify();
    };
    const retryLater = () => {
      status(false);
      retry = setTimeout(connect, delay);
      delay = Math.min(delay * 2, 30000);
    };
    const connect = () => {
      if (!active || socket) return;
      clearTimeout(retry);
      let ws;
      try {
        ws = new WebSocket("ws://" + worker + "/ws");
      } catch {
        return retryLater();
      }
      socket = ws;
      timeout = setTimeout(() => ws.close(), 6000);
      ws.onopen = () => {
        if (socket !== ws) return;
        clearTimeout(timeout);
        delay = 1000;
        status(true);
        refresh(); // Cover changes between the initial read and connection, including reconnects.
      };
      ws.onmessage = ({ data }) => {
        if (socket !== ws || typeof data !== "string" || data.length > 220) return;
        let msg;
        try { msg = JSON.parse(data); } catch { return; }
        if (msg?.type === "position") {
          if (this.signedIn && msg.peer === this.other && this.present.has(this.peer) &&
              this.present.has(msg.peer) && validPosition(msg, true)) {
            const floorChanged = this.remote?.floor !== msg.floor;
            this.remote = msg;
            if (floorChanged) this.notify();
          }
          return;
        }
        if (!msg || Object.keys(msg).length !== 3) return;
        if (msg.type === "presence") {
          if (!this.signedIn || !["demo-a", "demo-b"].includes(msg.peer) || typeof msg.online !== "boolean") return;
          if (msg.peer === this.peer && msg.online) scheduleRenewal(ws);
          if (this.present.has(msg.peer) === msg.online) return;
          if (msg.online) this.present.add(msg.peer);
          else {
            this.present.delete(msg.peer);
            this.remote = null;
          }
          this.notify();
          return;
        }
        if (batch || msg.type !== "desk:changed" ||
            msg.day !== today() || !this.ids.has(msg.deskId)) return;
        batch = setTimeout(() => { batch = undefined; refresh(); }, 60);
      };
      ws.onclose = () => {
        if (socket !== ws) return;
        clearTimeout(timeout);
        socket = undefined;
        retryLater();
      };
    };
    const pause = () => {
      active = false;
      clearTimeout(retry);
      clearTimeout(timeout);
      clearTimeout(batch);
      batch = undefined;
      const old = socket;
      socket = undefined;
      old?.close();
      status(false);
    };
    const resume = () => {
      if (document.hidden) return pause();
      active = true;
      connect();
    };
    // Keep the existing 30-second checks as recovery for a silent socket and WIB rollover.
    const stopPolling = super.subscribeUpdates(refresh);
    const hide = event => event.persisted ? pause() : stop();
    const stop = () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("pagehide", hide);
      this.updateSession = undefined;
      this.sendMove = undefined;
      stopPolling();
      pause();
    };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("pagehide", hide);
    resume();
    return stop;
  }
}
