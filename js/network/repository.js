import { ENDPOINT } from "./config.js";

const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
export const today = () => fmt.format(new Date());

async function request(data, signal) {
  if (!ENDPOINT) throw Error("Layanan data asli dinonaktifkan dalam paket simulasi.");
  const timeout = AbortSignal.timeout(20000);
  const response = await fetch(ENDPOINT, {
    cache: "no-store",
    signal: signal && AbortSignal.any ? AbortSignal.any([signal, timeout]) : timeout,
    ...(data && { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data) }),
  });
  if (!response.ok) throw Error("Server tidak dapat dihubungi.");
  const result = await response.json();
  if (!result.ok) {
    const error = Error(result.msg || "Permintaan ditolak server.");
    if (result.authRequired === true) error.authRequired = true;
    throw error;
  }
  return result;
}
export async function layoutLogin(username, password) {
  await request({ a: "layoutLogin", username, password });
}

// Adapters return the original {tgl, desks} snapshot. Only Office owns session
// checks, stale-response handling and the state shared by UI and scene.
export class OfficeRepository {
  subscribeUpdates(refresh) {
    let timer;
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const visible = () => {
      if (document.hidden) return stop();
      if (timer === undefined) timer = setInterval(refresh, 30000);
      refresh();
    };
    const restore = e => { if (e.persisted) visible(); };
    const hide = e => e.persisted ? stop() : unsubscribe();
    const unsubscribe = () => {
      stop();
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", visible);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("pagehide", hide);
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", visible);
    window.addEventListener("pageshow", restore);
    window.addEventListener("pagehide", hide);
    if (!document.hidden) timer = setInterval(refresh, 30000);
    return unsubscribe;
  }
}

export class GasSheetsAdapter extends OfficeRepository {
  getDesks(token) { return request(token ? { a: "desks", token } : undefined); }
  login(token, signal) { return request({ a: "login", token }, signal); }
  createReservation({ token, desk, coords }) {
    return request({ a: "reserve", token, desk, ...coords });
  }
  cancelReservation({ token, desk }) { return request({ a: "cancel", token, desk }); }
  saveAvatar({ token, packed }) { return request({ a: "avatar", token, avatar: packed }); }
}

export class MockAdapter extends OfficeRepository {
  constructor(model) {
    super();
    this.key = "sireja.v2.demo.profile." + model;
    this.desks = {};
    const samples = ["ipds-3", "pengolahan-2", "pengolahan-8", "teknis-4", "teknis-10", "tu-2", "tu-5"];
    samples.forEach((key, i) => {
      this.desks[key] = {
        id: "demo-" + i,
        model: ["wanita", "pria", "hijab", "wanita", "pria", "hijab", "pria"][i],
        n: ["Laras", "Bayu", "Ratna", "Nala", "Bima", "Rara", "Putra"][i],
      };
    });
  }
  async getDesks() { return { tgl: today(), desks: this.desks }; }
  async login() {
    let avatar;
    try { avatar = JSON.parse(localStorage.getItem(this.key)); } catch {}
    return { nama: "Pengguna demo", id: "me", avatar };
  }
  async createReservation({ desk, user, avatar }) {
    this.desks[desk] = { n: user.name, id: user.id, a: avatar };
    return this.getDesks();
  }
  async cancelReservation({ desk }) {
    delete this.desks[desk];
    return this.getDesks();
  }
  async saveAvatar({ next }) {
    // A new page starts with no simulated reservation or private desk note.
    const { note, ...profile } = next;
    localStorage.setItem(this.key, JSON.stringify(profile));
  }
}
