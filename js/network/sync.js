import { MockAdapter, today } from "./repository.js";

const worker = "127.0.0.1:8787";

export function syncDemo(params, origin, model, plans, notify) {
  const actor = params.get("sync");
  if (origin !== "http://127.0.0.1:3000" || !params.has("demo") || !["a", "b"].includes(actor)) return;
  const ids = new Set(plans.flatMap(p => p.desks.map(d => d.id)));
  return new SharedDemo(model, actor, ids, notify);
}

// Profile data stays in the browser. Only desk assignments for actors a and b are shared.
class SharedDemo extends MockAdapter {
  constructor(model, actor, ids, notify) {
    super(model);
    this.syncActor = actor;
    this.name = "Demo " + actor.toUpperCase();
    this.key += ".sync." + actor;
    this.ids = ids;
    this.notify = notify;
  }

  async login() {
    const { avatar } = await super.login();
    return { nama: this.name, id: "sync-" + this.syncActor, avatar };
  }

  getDesks() { return this.snapshot(); }
  createReservation({ desk }) { return this.snapshot("reserve", desk); }
  cancelReservation({ desk }) { return this.snapshot("cancel", desk); }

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
    const status = connected => {
      this.connected = connected;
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
        if (socket !== ws || typeof data !== "string" || data.length > 160 || batch) return;
        let msg;
        try { msg = JSON.parse(data); } catch { return; }
        if (msg?.type !== "desk:changed" || Object.keys(msg).length !== 3 ||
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
