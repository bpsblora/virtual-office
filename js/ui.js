import { deskState, longDate, paintDesk, welcome } from "./reservation.js";
import { initProfile } from "./profile/editor.js";
import { noteFor } from "./profile/model.js";
import { tools } from "./systems/plan.js";
import { ENDPOINT } from "./network/config.js";
const facilities = (d) => (d.tools || []).map((k) => tools[k]).join(", ");
const paths = {
  people: "M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5v1",
  down: "M6 9l6 6 6-6",
  more: "M4 11h2v2H4zm7 0h2v2h-2zm7 0h2v2h-2z",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  back: "M20 12H5m6-6-6 6 6 6",
  key: "M14 4a5 5 0 1 1-1 8L6 19H3v-3l7-7a5 5 0 0 1 4-5m2 4h.1",
  eye: "M2 12Q12-4 22 12 12 28 2 12zM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0",
  hide: "M3 3l18 18M9 6q7-3 13 6l-3 4M5 8l-3 4q6 9 14 5M10 10q-2 4 4 4",
  edit: "M4 16 16 4l4 4-12 12H4zm10-10 4 4M11 20h10",
  user: "M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  target:
    "M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  desk: "M3 14h18M5 14v7m14-7v7M6 3h12v8H6zM12 11v3",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01",
  refresh: "M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5",
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15",
  route: "M4 20v-8h16m-4-4 4 4-4 4M4 4v3",
  pixel: "M3 3h7v7H3zM3 14h7v7H3zM14 14h7v7h-7zM17 2v8m-4-4h8",
  upload: "M12 3v13m-5-10 5-4 5 4M4 15v5h16v-5",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  close: "M6 6l12 12m-12 0 12-12",
};
export const $ = (id) => document.getElementById(id);
const icons = (key) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
const label = (node, text) => {
  if (node.textContent !== text) node.textContent = text;
};
const describe = (d) => d.room + " · Lantai " + d.floor;
const friendly = (e) =>
  e.name === "TimeoutError" || e instanceof TypeError
    ? "Koneksi gagal. Periksa jaringan dan status meja."
    : e.message;

export class OfficeUI {
  constructor(plans, pack, office, bus) {
    this.pack = pack;
    this.bus = bus;
    bus.on({
      "scene:ready": () => this.ready(),
      "office:changed": () => this.update(),
      "floor:changed": map => this.floor(map),
      "view:changed": view => this.track(view),
      "desk:hover": desk => this.hover(desk),
      "desk:selected": desk => this.select(desk),
      "avatar:arrived": id => this.toast("Tiba di " + id.toUpperCase()),
      "notice": text => this.toast(text),
    });
    this.office = office;
    this.desks = plans.flatMap((m) => m.desks);
    this.pins = [];
    this.requiredTools = new Set();
    for (const el of document.querySelectorAll("[data-icon]")) el.innerHTML = icons(el.dataset.icon);
    for (const btn of document.querySelectorAll("[data-dismiss]")) {
      btn.innerHTML = "<i>" + icons("close") + "</i>";
      btn.setAttribute("aria-label", "Tutup");
      btn.onclick = () => btn.closest("dialog").close();
    }
    if (office.demo) {
      $("mode-badge").hidden = false;
      $("login-title").textContent = "Masuk ke simulasi";
      $("login-info").textContent =
        "Coba pilih meja dan atur karakter dengan akun contoh. Anda tidak memerlukan token atau izin lokasi.";
      $("token-field").hidden = true;
      $("token").required = false;
      $("login-foot").textContent = "Data pegawai dan reservasi asli tidak berubah.";
      $("sign-in").textContent = "Masuk sebagai demo";
      if (office.repository.syncActor) {
        $("sign-in").textContent = "Masuk sebagai " + office.repository.name;
        $("login-info").textContent = "Dua akun contoh berbagi status meja di komputer ini. Profil tetap lokal.";
        $("demo-link").href = "?demo&sync=" + (office.repository.syncActor === "a" ? "b" : "a");
        $("demo-link").target = "_blank";
        $("demo-link").rel = "noopener";
        $("demo-link").textContent = "Buka akun demo lain di tab baru";
      } else if (ENDPOINT) {
        $("demo-link").href = "./";
        $("demo-link").textContent = "Kembali ke kantor dengan data server";
      } else $("demo-link").remove();
    } else $("login-info").textContent = "Gunakan token pegawai Anda untuk memesan meja dan mengatur profil.";
  }
  ready() {
    $("admin-open").disabled = false;
    $("load").hidden = true;
    for (const button of document.querySelectorAll("[data-floor]"))
      button.onclick = () => {
        const floor = Number(button.dataset.floor);
        if (this.map.floor !== floor) this.bus.emit("floor:request", floor);
      };
    $("overview").onclick = () => this.bus.emit("camera:overview");
    $("follow").onclick = () => this.bus.emit("camera:center");
    $("plus").onclick = () => this.bus.emit("camera:zoom", 1.3);
    $("minus").onclick = () => this.bus.emit("camera:zoom", 1 / 1.3);
    welcome($("welcome-art"), this.pack.art);
    $("count").onclick = $("finder-retry").onclick = () => this.reloadDesks();
    $("help").onclick = $("guide-open").onclick = () => $("guide").showModal();
    $("more-menu").addEventListener(
      "click",
      (e) => {
        if (e.target.closest("button")) $("more-menu").hidePopover();
      },
      true,
    );
    $("search").onclick = () => this.find();
    $("reset-filters").onclick = () => this.find();
    $("back-results").onclick = () => {
      $("detail").close();
      this.find(false, true);
    };
    document.addEventListener("keydown", (e) => {
      if (e.key === "/" && !document.querySelector("dialog[open],:popover-open")) {
        e.preventDefault();
        $("search").click();
      }
    });
    for (const id of ["query", "level", "free"]) $(id).oninput = () => this.results();
    $("go-desk").onclick = () => {
      $("detail").close();
      this.bus.emit("desk:visit", this.selected);
    };
    $("my-desk").onclick = () => {
      const d = this.office.ready && this.desks.find((o) => o.id === this.office.mine);
      if (d) this.select(d);
      else this.find(this.office.ready);
    };
    this.editor = initProfile(this);
    $("account").onclick = () => this.login();
    $("show-token").onclick = () => this.revealToken($("token").type === "password");
    $("login").addEventListener("close", () => {
      $("token").value = "";
      this.revealToken(false);
    });
    $("login").oncancel = () => this.loginRequest?.abort();
    $("login").querySelector("[data-dismiss]").onclick = () => {
      this.loginRequest?.abort();
      $("login").close();
    };
    $("login-form").onsubmit = (e) => {
      e.preventDefault();
      this.signIn();
    };
    $("detail").oncancel = (e) => {
      if (this.office.pending) e.preventDefault();
    };
    $("keep").onclick = () => $("cancel-booking").close();
    $("release").onclick = () => {
      $("cancel-booking").close();
      if (this.office.user === this.cancelUser && this.office.ready && this.office.mine === this.selected.id)
        this.book(true);
      else $("book-error").textContent = "Status reservasi berubah. Periksa kembali meja Anda.";
    };
    $("logout").onclick = () => {
      this.office.logout();
    };
    $("book").onclick = () => this.book();
    this.update();
    this.office.start();
  }
  toast(message) {
    clearTimeout(this.timer);
    $("toast").textContent = message;
    $("toast").hidden = false;
    this.timer = setTimeout(() => ($("toast").hidden = true), 3200);
  }
  revealToken(show) {
    $("token").type = show ? "text" : "password";
    $("show-token").setAttribute("aria-pressed", String(show));
    $("show-token").ariaLabel = show ? "Sembunyikan token" : "Tampilkan token";
    $("show-token").querySelector("i").innerHTML = icons(show ? "hide" : "eye");
  }
  login() {
    if (this.office.user) return this.editor.open();
    $("token").value = "";
    $("login-error").textContent = "";
    const chosen = $("detail").open ? this.selected : null;
    $("login-context").hidden = !chosen;
    $("login-context").textContent = chosen
      ? "Pilihan Anda · " + chosen.id.toUpperCase() + " · " + describe(chosen)
      : "";
    $("login").showModal();
    $(this.office.demo ? "sign-in" : "token").focus();
  }
  async signIn() {
    if (this.loggingIn) return;
    const token = $("token").value.trim();
    if (!token && !this.office.demo) {
      $("login-error").textContent = "Masukkan token pegawai Anda.";
      $("token").focus();
      return;
    }
    const button = $("sign-in"),
      title = button.textContent;
    const lock = (value) => {
      this.loggingIn = value;
      button.disabled = $("token").disabled = $("show-token").disabled = value;
      $("login-form").setAttribute("aria-busy", String(value));
    };
    const request = (this.loginRequest = new AbortController());
    lock(true);
    button.textContent = "Memeriksa akun…";
    $("login-error").textContent = "";
    this.revealToken(false);
    try {
      await this.office.login(token, undefined, request.signal);
      if (request.signal.aborted || !this.office.user) return;
      $("token").value = "";
      $("login").close();
      if (!$("detail").open) this.toast("Selamat datang, " + this.office.user.name);
      this.reloadDesks(true);
    } catch (err) {
      if (!request.signal.aborted) $("login-error").textContent = friendly(err);
    } finally {
      this.loginRequest = null;
      button.textContent = title;
      lock(false);
      if ($("login").open && !this.office.demo) {
        $("token").focus();
        $("token").select();
      }
    }
  }
  async reloadDesks(afterLogin = false) {
    if (this.reloading || this.office.pending) return;
    this.reloading = true;
    $("count").disabled = $("finder-retry").disabled = true;
    $("count").setAttribute("aria-busy", "true");
    if ($("detail").open) this.detail();
    try {
      await this.office.read();
    } finally {
      this.reloading = false;
      $("count").disabled = $("finder-retry").disabled = false;
      $("count").removeAttribute("aria-busy");
      if ($("detail").open) {
        this.detail();
        if (afterLogin) $("book").focus();
      } else if (!afterLogin && !$("finder").open)
        this.toast(this.office.ready ? "Status meja diperbarui" : "Belum tersambung. Periksa koneksi Anda.");
    }
  }
  find(available = false, back = false) {
    const dialog = $("finder");
    if (!back) {
      $("query").value = "";
      $("level").value = "";
      $("free").checked = available;
      this.requiredTools.clear();
      const filters = $("facility-filter");
      const present = new Set(this.desks.flatMap((d) => d.tools));
      filters.hidden = !present.size;
      filters.replaceChildren();
      for (const [key, label] of Object.entries(tools)) {
        if (!present.has(key)) continue;
        const btn = document.createElement("button");
        btn.textContent = label;
        btn.dataset.facility = key;
        btn.setAttribute("aria-pressed", "false");
        btn.onclick = () => {
          if (this.requiredTools.has(key)) this.requiredTools.delete(key);
          else this.requiredTools.add(key);
          btn.setAttribute("aria-pressed", String(this.requiredTools.has(key)));
          this.results();
        };
        filters.append(btn);
      }
    }
    this.results();
    if (!dialog.open) dialog.showModal();
    $("results").scrollTop = back ? this.lastScroll : 0;
    if (back)
      $("results")
        .querySelector('[data-desk="' + this.selected.id + '"]')
        ?.focus({ preventScroll: true });
    else if (!available && !matchMedia("(pointer:coarse)").matches) $("query").focus();
  }
  floor(m) {
    this.map = m;
    $("toast").hidden = true;
    $("pins").replaceChildren();
    this.hover(null);
    for (const b of document.querySelectorAll("[data-floor]"))
      b.setAttribute("aria-pressed", String(+b.dataset.floor === m.floor));
    const add = ([text, x, y], cls = "") => {
      const el = document.createElement("span");
      el.textContent = text;
      el.className = cls;
      $("pins").append(el);
      return { x, y, el };
    };
    this.pins = m.labels.map((o) => add(o));
    this.pins.push(
      add([m.floor === 1 ? "Naik ke Lt. 2" : "Turun ke Lt. 1", m.stair.x, m.stair.y - 164], "stairs"),
    );
    this.self = add([this.office.avatar?.status || "Anda", 0, 0], "self");
    if (this.office.repository.syncActor) {
      this.peerPin = add([this.office.repository.other === "demo-a" ? "Demo A" : "Demo B", 0, 0], "self peer");
      this.peerPin.el.hidden = true;
    }
    this.count();
  }
  count() {
    if (!this.map) return;
    const api = this.office;
    const free = this.map.desks.filter((d) => !api.desks[d.id]).length;
    const total = this.map.desks.length;
    const mine = api.ready ? this.desks.find((o) => o.id === api.mine) : null;
    const loading = api.state === "loading";
    if (api.repository.syncActor) {
      const state = loading ? "…" : !api.ready ? "Luring" : api.repository.connected ? "Live" : "Berkala";
      $("mode-badge").textContent = api.repository.name + " · " + state;
    }
    const mineHere = Number(mine?.floor === this.map.floor);
    const date = longDate.format(new Date());
    for (const e of document.querySelectorAll(".date-label")) e.textContent = date;
    $("count").querySelector("span").textContent = api.ready
      ? free + " dari " + total + " tersedia"
      : loading
        ? "Memuat meja…"
        : "Coba sambungkan";
    $("count").ariaLabel = $("count").querySelector("span").textContent + ". Perbarui status";
    $("capacity").hidden = !api.ready;
    const counts = [free, total - free - mineHere, mineHere];
    [...$("capacity").children].forEach((el, i) => {
      el.style.flex = counts[i];
      el.hidden = !counts[i];
    });
    $("res-title").textContent = mine
      ? mine.id.toUpperCase() + " · Lt. " + mine.floor
      : !api.ready && !loading
        ? "Status belum tersedia"
        : "Reservasi meja";
    $("res-meta").textContent = mine ? "Meja saya · " + mine.room : date;
    $("my-desk").querySelector("span").textContent = mine ? "Meja saya" : "Cari meja";
    $("my-desk").disabled = !!api.pending;
    paintDesk($("desk-pixel"), this.pack.art, mine?.key || "meja_S");
  }
  track(view) {
    const p = view.avatar;
    const headY = p.y - (view.seated ? 49 : 59) * view.scaleY * view.zoom;
    const { width, height } = view;
    function place(pin, x, y, show) {
      x = Math.round(x);
      y = Math.round(y);
      if (pin.el.hidden === show) pin.el.hidden = !show;
      if (show && (pin.sx !== x || pin.sy !== y)) {
        pin.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
        pin.sx = x;
        pin.sy = y;
      }
    }
    for (let i = 0; i < this.pins.length; i++) {
      const pin = this.pins[i],
        s = view.screen(pin);
      let show =
        s.x > 44 &&
        s.x < width - 44 &&
        s.y > 28 &&
        s.y < height - 10 &&
        !(s.x < 225 && s.y < 122) &&
        !(s.x > width - 90 && s.y > height - 232) &&
        !(width > 760 && s.y > height - 95 && Math.abs(s.x - width / 2) < 225) &&
        !(Math.abs(s.x - p.x) < 63 && s.y > headY - 36 && s.y < p.y + 24);
      for (let j = 0; show && j < i; j++) {
        const other = this.pins[j];
        if (!other.el.hidden && Math.abs(other.sx - s.x) < 96 && Math.abs(other.sy - s.y) < 30) show = false;
      }
      place(pin, s.x, s.y, show);
    }
    let pinY = headY - 5;
    if (view.desk) {
      const at = view.screen(view.desk);
      const markerY = at.y - (view.desk.key.startsWith("kubikel") ? 4 : 30) * view.zoom;
      if (Math.abs(at.x - p.x) < 50 && Math.abs(markerY - (pinY - 12)) < 16 + 8 * view.zoom)
        pinY = Math.min(pinY, markerY - 10 * view.zoom - 6);
    }
    place(this.self, p.x, pinY, !view.fit);
    if (this.peerPin) {
      const peer = view.remote;
      if (!peer || view.fit) this.peerPin.el.hidden = true;
      else {
        const offset = (view.pose === "sit" ? 49 : 59) * view.scaleY * view.zoom;
        let y = peer.y - offset - 5;
        if (Math.abs(peer.x - p.x) < 64 && Math.abs(y - pinY) < 28) y = pinY - 29;
        if (this.peerPin.el.dataset.pose !== view.pose) this.peerPin.el.dataset.pose = view.pose;
        place(this.peerPin, peer.x, y, true);
      }
    }
    for (const [id, on] of [
      ["follow", view.follow],
      ["overview", view.fit],
    ]) {
      if ($(id).getAttribute("aria-pressed") !== String(on)) $(id).setAttribute("aria-pressed", String(on));
    }
    if (this.hovered) {
      const at = view.screen(this.hovered);
      place(
        this.hoverPin,
        Math.max(95, Math.min(width - 95, at.x)),
        at.y - 44 * view.zoom,
        at.y > 70,
      );
    }
  }
  status(d) {
    return deskState(this.office, d).label;
  }
  presence() {
    const { repository, user } = this.office;
    if (!repository.syncActor) return;
    const button = $("presence"), list = $("presence-list");
    button.hidden = !user;
    if (!user && list.matches(":popover-open")) list.hidePopover();
    const known = !!user && repository.connected && repository.present.has(repository.peer);
    const count = known ? repository.present.size + " hadir" : "Menunggu";
    label($("presence-count"), count);
    button.ariaLabel = "Kehadiran di kantor virtual, " + count;
    button.classList.toggle("online", known);
    for (const row of list.querySelectorAll("[data-peer]")) {
      const peer = row.dataset.peer;
      const online = known && repository.present.has(peer);
      const name = peer === "demo-a" ? "Demo A" : "Demo B";
      label(row.querySelector("span"), name + (peer === repository.peer ? " (Anda)" : ""));
      const floor = peer === repository.remote?.peer ? repository.remote.floor : null;
      label(row.querySelector("small"), !known ? "Menunggu" : !online ? "Tidak hadir" :
        floor ? "Hadir · Lt. " + floor : "Hadir");
      row.classList.toggle("online", online);
    }
  }
  hover(d) {
    this.hovered = d;
    this.hoverPin = { el: $("hover") };
    $("hover").hidden = !d;
    if (d) label($("hover"), d.id.toUpperCase() + " · " + this.status(d));
  }
  update() {
    this.editor?.sync();
    this.presence();
    if (this.self) this.self.el.textContent = this.office.avatar?.status || "Anda";
    this.count();
    const user = this.office.user;
    $("account").classList.toggle("signed", !!user);
    $("account").querySelector("span").textContent = user ? "Profil" : "Masuk";
    $("account").ariaLabel = user ? "Profil " + user.name : "Masuk";
    $("account").disabled = $("logout").disabled = !!this.office.pending;
    if (!this.office.canReadNotes) $("occupant-note").textContent = "";
    if ($("finder").open) this.results(true);
    if ($("detail").open) this.detail();
    if (this.hovered) this.hover(this.hovered);
  }
  results(preserve = false) {
    const api = this.office,
      key = $("query").value.trim().toLowerCase(),
      floor = $("level").value;
    const list = $("results");
    const focused = document.activeElement?.dataset.desk;
    const scroll = preserve ? list.scrollTop : 0;
    const activeFloor = this.map.floor;
    const items = document.createDocumentFragment();
    const required = [...this.requiredTools];
    let matches = 0,
      available = 0;
    for (const d of [...this.desks].sort(
      (a, b) => Number(a.floor !== activeFloor) - Number(b.floor !== activeFloor),
    )) {
      const who = api.ready ? api.desks[d.id]?.n : "";
      if (floor && Number(floor) !== d.floor) continue;
      if (!required.every((tool) => d.tools.includes(tool))) continue;
      const state = deskState(api, d);
      if (api.ready && $("free").checked && state.tone !== "free") continue;
      if (![d.id, d.room, who || "", facilities(d)].join(" ").toLowerCase().includes(key)) continue;
      matches++;
      if (state.tone === "free") available++;
      const b = document.createElement("button");
      b.dataset.desk = d.id;
      const info = document.createElement("span"),
        title = document.createElement("strong"),
        sub = document.createElement("small");
      title.textContent = d.id.toUpperCase();
      sub.textContent = describe(d) + (who ? " · " + who : "");
      info.append(title, sub);
      if (facilities(d)) {
        const tags = document.createElement("small");
        tags.textContent = facilities(d);
        info.append(tags);
      }
      const tag = document.createElement("em");
      tag.textContent = state.label;
      tag.className = state.tone;
      const picture = document.createElement("canvas");
      picture.width = 128;
      picture.height = 128;
      picture.setAttribute("aria-hidden", "true");
      paintDesk(picture, this.pack.art, d.key);
      b.append(picture, info, tag);
      b.onclick = () => {
        this.lastScroll = list.scrollTop;
        $("finder").close();
        this.select(d, true);
      };
      items.append(b);
    }
    list.replaceChildren(items);
    if (!matches) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Tidak ada meja yang cocok. Coba ubah kata kunci atau filter.";
      list.append(empty);
    }
    if (focused) list.querySelector('[data-desk="' + focused + '"]')?.focus({ preventScroll: true });
    list.scrollTop = scroll;
    $("result-count").textContent =
      matches + " meja" + (api.ready && !$("free").checked ? " · " + available + " tersedia" : "");
    $("free").disabled = !api.ready;
    $("finder-retry").hidden = api.ready || api.state === "loading";
    $("reset-filters").hidden = !key && !floor && !$("free").checked && !required.length;
  }
  select(d, fromSearch = false) {
    this.hover(null);
    this.selected = d;
    $("back-results").hidden = !fromSearch;
    $("book-error").textContent = "";
    paintDesk($("desk-preview"), this.pack.art, d.key);
    this.detail();
    if (!$("detail").open) $("detail").showModal();
  }
  detail() {
    const d = this.selected,
      api = this.office,
      state = deskState(api, d);
    $("desk-title").textContent = d.id.toUpperCase();
    $("room-name").textContent = describe(d);
    $("desk-tools").replaceChildren(...(d.tools || []).map(key => {
      const tag = document.createElement("span");
      tag.textContent = tools[key];
      return tag;
    }));
    $("availability").textContent = state.label;
    $("availability").className = state.tone;
    const data = api.ready && api.desks[d.id];
    $("occupant").textContent = data ? [data.n, data.a?.status].filter(Boolean).join(" · ") : "";
    $("occupant-note").textContent = api.canReadNotes && data ? noteFor(data.a, d.id, api.day) : "";
    $("notice").textContent = this.reloading ? "Sedang memeriksa ketersediaan meja…" : state.notice;
    const b = $("book");
    b.disabled = !!api.pending || !!this.reloading;
    $("go-desk").disabled =
      $("detail").querySelector("[data-dismiss]").disabled =
      $("back-results").disabled =
        !!api.pending;
    b.textContent = api.pending
      ? api.progress || "Memproses…"
      : this.reloading
        ? "Memperbarui…"
        : state.button;
    b.dataset.action = state.action;
    b.className = state.action === "cancel" ? "danger-outline" : "primary";
    $("go-desk").className = state.action === "cancel" ? "primary" : "";
    if ($("cancel-booking").open && state.action !== "cancel") $("cancel-booking").close();
  }
  async book(confirmed = false) {
    const api = this.office,
      d = this.selected,
      action = $("book").dataset.action;
    if (api.pending || this.reloading) return;
    if (action !== deskState(api, d).action) {
      this.detail();
      return;
    }
    $("book-error").textContent = "";
    if (action === "login") return this.login();
    if (action === "read") return this.reloadDesks();
    if (action === "mine") return this.select(this.desks.find((o) => o.id === api.mine));
    if (action === "find") {
      $("detail").close();
      return this.find(true);
    }
    if (action === "cancel" && !confirmed) {
      this.cancelUser = api.user;
      $("cancel-info").textContent =
        d.id.toUpperCase() + " di " + describe(d) + " akan tersedia kembali untuk pegawai lain hari ini.";
      $("cancel-booking").showModal();
      $("keep").focus();
      return;
    }
    try {
      await api.book(action, d.id);
      if (this.selected === d && $("detail").open) {
        $("detail").close();
        if (action === "reserve") this.bus.emit("desk:visit", d);
      }
      this.toast(
        d.id.toUpperCase() + (action === "reserve" ? " berhasil dipesan" : " · Reservasi dibatalkan"),
      );
    } catch (err) {
      if (this.selected === d && $("detail").open) $("book-error").textContent = friendly(err);
      else this.toast(friendly(err));
    }
  }
}
