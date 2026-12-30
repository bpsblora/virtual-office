import { normalizeAvatar } from "../profile/model.js";
import { packAvatar } from "../profile/avatar-config.js";
import { GasSheetsAdapter, MockAdapter, today } from "./repository.js";
import { sessionDuration, validUntil } from "./session.js";
export { today } from "./repository.js";

const sessionKey = "sireja.v2.session";
function removeNotes(desks) {
  for (const desk of Object.values(desks)) {
    if (desk.a?.note) delete desk.a.note;
  }
}
function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(Error("Lokasi tidak tersedia di perangkat ini."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const lat = coords?.latitude, lng = coords?.longitude;
        if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180)
          return reject(Error("Lokasi tidak valid. Coba lagi."));
        resolve({ lat, lng });
      },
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
  constructor(demo, change, model = "pria", repository = demo ? new MockAdapter(model) : new GasSheetsAdapter()) {
    this.model = model;
    this.repository = repository;
    this.demo = demo;
    this.change = change;
    this.state = "loading";
    this.desks = {};
    this.version = 0;
    this.loginVersion = 0;
  }
  get mine() {
    return this.user ? Object.keys(this.desks).find((id) => this.desks[id].id === this.user.id) : null;
  }
  get ready() {
    return this.state === "ready" && this.day === today();
  }
  get canReadNotes() {
    return !!this.user && this.until > Date.now() && !this.repository.syncActor && (this.demo || this.deskNotes);
  }
  async start() {
    const refresh = () => {
      if (this.user && Date.now() >= this.until) this.logout();
      if (document.hidden) return;
      if (this.pending) this.refreshAfterWrite = true;
      else this.read();
    };
    if (!this.demo) {
      let saved;
      try {
        const raw = sessionStorage.getItem(sessionKey);
        if (raw !== null) saved = JSON.parse(raw);
      } catch {
        this.logout();
      }
      if (validUntil(saved?.until) && typeof saved.token === "string" && saved.token.trim()) {
        const attempt = this.loginVersion + 1;
        try {
          await this.login(saved.token, saved.until);
        } catch {
          if (attempt === this.loginVersion) this.logout();
        }
      } else if (saved !== undefined) this.logout();
    }
    await this.read();
    this.unsubscribe?.();
    this.unsubscribe = this.repository.subscribeUpdates(refresh);
  }
  async login(token, until = Date.now() + sessionDuration, signal) {
    const attempt = ++this.loginVersion;
    const result = await this.repository.login(token, signal);
    if (signal?.aborted) return;
    if (attempt !== this.loginVersion) return;
    if (!result.id || !validUntil(until)) throw Error("Sesi atau identitas pegawai tidak valid.");
    if (!this.demo) sessionStorage.setItem(sessionKey, JSON.stringify({ token, until }));
    const raw = (this.demo && this.lastDemo) || result.avatar;
    this.deskNotes = result.deskNotes === true;
    this.avatar = raw ? normalizeAvatar(raw, this.model) : null;
    if (!this.demo && !this.deskNotes && this.avatar) delete this.avatar.note;
    this.token = token;
    this.until = until;
    this.user = { id: result.id, name: result.nama };
    this.repository.setSignedIn?.(true);
    clearTimeout(this.expiry);
    this.expiry = setTimeout(() => this.logout(), Math.max(0, until - Date.now()));
    this.expiry.unref?.(); // Do not keep a local Node test process alive.
    this.change();
  }
  logout() {
    clearTimeout(this.expiry);
    this.until = 0;
    this.loginVersion++;
    this.version++;
    this.deskNotes = false;
    removeNotes(this.desks);
    if (!this.demo) {
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {}
    }
    if (this.demo) this.lastDemo = this.avatar;
    this.avatar = this.user = this.token = null;
    this.repository.setSignedIn?.(false);
    this.change();
  }
  apply(data) {
    if (!data.desks || !data.tgl || data.tgl !== today()) throw Error("Data hari ini belum tersedia.");
    this.day = data.tgl;
    this.desks = data.desks;
    if (!this.canReadNotes) removeNotes(this.desks);
    if (this.avatar) {
      const note = this.desks[this.mine]?.a?.note;
      if (note && note.day === this.day && note.desk === this.mine) this.avatar.note = note;
      else delete this.avatar.note;
    }
    this.state = "ready";
  }
  async read() {
    if (this.pending) return;
    this.refreshAfterWrite = false;
    const version = ++this.version;
    try {
      const data = await this.repository.getDesks(this.canReadNotes ? this.token : undefined);
      if (version !== this.version) return;
      if (this.user && this.until <= Date.now()) this.logout();
      this.apply(data);
    } catch (error) {
      if (version !== this.version) return;
      if (error.authRequired) this.logout();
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
    if (next.note && !this.canReadNotes) throw Error("Server belum mendukung catatan khusus pegawai.");
    if (next.note && (!this.ready || !this.mine || next.note.desk !== this.mine || next.note.day !== today()))
      throw Error("Reservasi berubah. Periksa catatan meja.");
    const packed = packAvatar(next);
    this.version++;
    this.pending = true;
    this.change();
    try {
      await this.repository.saveAvatar({ token: this.token, packed, next });
      if (user !== this.user || this.until <= Date.now()) throw Error("Sesi berubah. Silakan masuk kembali.");
      this.avatar = next;
      if (this.mine) this.desks[this.mine].a = packed;
    } finally {
      this.pending = false;
      this.change();
      if (this.refreshAfterWrite) this.read();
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
    this.progress = action === "cancel" ? "Membatalkanâ€¦" : this.demo ? "Memesanâ€¦" : "Menunggu lokasiâ€¦";
    const user = this.user;
    this.version++;
    this.change();
    let sent = false;
    try {
      const reserve = action === "reserve";
      const coords = reserve && !this.demo ? await locate() : {};
      if (this.user !== user || this.until <= Date.now() || !this.ready)
        throw Error("Sesi berubah. Periksa kembali reservasi.");
      if (reserve && !this.demo) {
        this.progress = "Memesan…";
        this.change();
      }
      sent = true;
      const payload = { token: this.token, desk: id, coords, user, avatar: this.avatar };
      const data = reserve
        ? await this.repository.createReservation(payload)
        : await this.repository.cancelReservation(payload);
      if (this.user !== user || this.until <= Date.now()) throw Error("Sesi berubah. Silakan masuk kembali.");
      this.apply(data);
    } catch (error) {
      if (sent) this.state = "offline";
      throw error;
    } finally {
      this.pending = false;
      this.progress = "";
      this.change();
      if (!this.ready || this.refreshAfterWrite) this.read();
    }
  }
}
