import { normalizeAvatar } from "../profile/model.js";
import { packAvatar } from "../profile/avatar-config.js";
import { ENDPOINT } from "./config.js";

const sessionKey = "sireja.v2.session";
const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" });
export const today = () => fmt.format(new Date());
async function request(data, signal) {
  const timeout = AbortSignal.timeout(20000);
  const response = await fetch(ENDPOINT, {
    cache: "no-store",
    signal: signal && AbortSignal.any ? AbortSignal.any([signal, timeout]) : timeout,
    ...(data && { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(data) }),
  });
  if (!response.ok) throw Error("Server tidak dapat dihubungi.");
  const result = await response.json();
  if (!result.ok) throw Error(result.msg || "Permintaan ditolak server.");
  return result;
}
export async function layoutLogin(username, password) {
  await request({ a: "layoutLogin", username, password });
}
function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error("Lokasi tidak tersedia di perangkat ini."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      (error) =>
        reject(
          Error(
            error.code === 1
              ? "Akses lokasi ditolak. Izinkan lokasi di pengaturan situs, lalu coba lagi."
              : error.code === 3
                ? "Pemeriksaan lokasi terlalu lama. Coba lagi."
                : "Lokasi tidak ditemukan. Aktifkan layanan lokasi lalu coba lagi.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  });
}

export class Office {
  constructor(demo, change, model = "pria") {
    this.model = model;
    this.demoKey = "sireja.v2.demo.profile." + model;
    this.demo = demo;
    this.change = change;
    this.state = "loading";
    this.desks = {};
    this.version = 0;
    this.loginVersion = 0;
    if (demo) {
      const samples = ["ipds-3", "pengolahan-2", "pengolahan-8", "teknis-4", "teknis-10", "tu-2", "tu-5"];
      samples.forEach((key, i) => {
        this.desks[key] = {
          id: "demo-" + i,
          model: ["wanita", "pria", "hijab", "wanita", "pria", "hijab", "pria"][i],
          n: ["Laras", "Bayu", "Ratna", "Nala", "Bima", "Rara", "Putra"][i],
        };
      });
    }
  }
  get mine() {
    return this.user ? Object.keys(this.desks).find((id) => this.desks[id].id === this.user.id) : null;
  }
  get ready() {
    return this.state === "ready" && this.day === today();
  }
  async start() {
    const refresh = () => {
      if (this.user && Date.now() >= this.until) this.logout();
      if (!document.hidden) this.read();
    };
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(sessionKey));
    } catch {}
    if (!this.demo && saved) {
      if (saved.until > Date.now()) {
        const attempt = this.loginVersion + 1;
        try {
          await this.login(saved.token, saved.until);
        } catch {
          if (attempt === this.loginVersion) this.logout();
        }
      } else this.logout();
    }
    await this.read();
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("pagehide", (e) => {
      if (!e.persisted) {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", refresh);
        window.removeEventListener("online", refresh);
      }
    });
  }
  async login(token, until = Date.now() + 8 * 3600000, signal) {
    const attempt = ++this.loginVersion;
    const result = this.demo
      ? { nama: "Pengguna demo", id: "me" }
      : await request({ a: "login", token }, signal);
    if (signal?.aborted) return;
    if (attempt !== this.loginVersion) return;
    if (!result.id || until <= Date.now()) throw Error("Sesi atau identitas pegawai tidak valid.");
    if (!this.demo) sessionStorage.setItem(sessionKey, JSON.stringify({ token, until }));
    let raw = result.avatar;
    if (this.demo) {
      try {
        raw = JSON.parse(localStorage.getItem(this.demoKey));
      } catch {}
      if (this.lastDemo) raw = this.lastDemo;
    }
    this.avatar = raw ? normalizeAvatar(raw, this.model) : null;
    this.token = token;
    this.until = until;
    this.user = { id: result.id, name: result.nama };
    this.change();
  }
  logout() {
    this.loginVersion++;
    if (!this.demo) {
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {}
    }
    if (this.demo) this.lastDemo = this.avatar;
    this.avatar = this.user = this.token = null;
    this.change();
  }
  apply(data) {
    if (!data.desks || !data.tgl || data.tgl !== today()) throw Error("Data hari ini belum tersedia.");
    this.day = data.tgl;
    this.desks = data.desks;
    this.state = "ready";
  }
  async read() {
    if (this.pending) return;
    const version = ++this.version;
    try {
      const data = this.demo ? { tgl: today(), desks: this.desks } : await request();
      if (version !== this.version) return;
      this.apply(data);
    } catch {
      if (version !== this.version) return;
      this.state = "offline";
    }
    this.change();
  }
  async saveAvatar(draft) {
    if (this.pending) throw Error("Tunggu proses sebelumnya selesai.");
    const user = this.user;
    if (!user || this.until <= Date.now()) {
      this.logout();
      throw Error("Silakan masuk kembali.");
    }
    const next = normalizeAvatar(draft, this.model);
    if (next.note && (!this.ready || !this.mine || next.note.desk !== this.mine || next.note.day !== today()))
      throw Error("Reservasi berubah. Periksa catatan meja.");
    const packed = packAvatar(next);
    this.version++;
    this.pending = true;
    this.change();
    try {
      if (this.demo) {
        // A new page starts a fresh set of simulated reservations.
        const { note, ...profile } = next;
        localStorage.setItem(this.demoKey, JSON.stringify(profile));
      } else {
        await request({ a: "avatar", token: this.token, avatar: packed });
      }
      if (user !== this.user || this.until <= Date.now()) throw Error("Sesi berubah. Silakan masuk kembali.");
      this.avatar = next;
      if (this.mine) this.desks[this.mine].a = packed;
    } finally {
      this.pending = false;
      this.change();
    }
  }
  async book(action, id) {
    if (action !== "cancel" && action !== "reserve") throw Error("Aksi tidak dikenal.");
    if (this.pending || !this.ready) throw Error("Perbarui status meja terlebih dahulu.");
    if (!this.user || this.until <= Date.now()) {
      this.logout();
      throw Error("Silakan masuk kembali.");
    }
    if (action === "cancel" ? this.mine !== id : this.mine || this.desks[id])
      throw Error("Status meja sudah berubah.");
    this.pending = true;
    this.progress = action === "cancel" ? "Membatalkan…" : this.demo ? "Memesan…" : "Menunggu lokasi…";
    const user = this.user;
    this.version++;
    this.change();
    let sent = false;
    try {
      if (this.demo) {
        if (action === "cancel") delete this.desks[id];
        else this.desks[id] = { n: this.user.name, id: this.user.id, a: this.avatar };
      } else {
        const coords = action === "reserve" ? await locate() : {};
        if (this.user !== user || this.until <= Date.now() || !this.ready)
          throw Error("Sesi berubah. Periksa kembali reservasi.");
        sent = true;
        if (action === "reserve") {
          this.progress = "Memesan…";
          this.change();
        }
        const data = await request({ a: action, token: this.token, desk: id, ...coords });
        this.apply(data);
      }
    } catch (error) {
      if (sent) this.state = "offline";
      throw error;
    } finally {
      this.pending = false;
      this.progress = "";
      this.change();
      if (!this.ready) this.read();
    }
  }
}
