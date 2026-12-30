import { addAccents, outline } from "./details.js";
import { loungeAt, approach } from "../systems/seats.js";
import { Wardrobe } from "../profile/wardrobe.js";
import { background } from "./floor.js";
import { newGait, feet, step, resetFeet, restFrame, SPEED, AVATAR_SCALE } from "../systems/gait.js";
import { legs, beltY } from "../systems/legs.js";
import { canvas, poses, pivot } from "../systems/art.js";
import { route, deskAt, lineClear } from "../systems/plan.js";
import { PeerActor } from "./PeerActor.js";
import { bindInput } from "../systems/input.js";

const clamp = Phaser.Math.Clamp;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rowFor = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3);
const floorColor = { 1: "#84bf86", 2: "#a9c2cb" };
export class OfficeScene extends Phaser.Scene {
  constructor(plans, pack, office, bus) {
    super("office");
    this.plans = plans;
    this.pack = pack;
    this.office = office;
    this.bus = bus;
    this.vector = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this.path = [];
    this.row = 0;
    this.gait = newGait();
  }
  create() {
    this.camera = this.cameras.main;
    this.camera.roundPixels = true;
    for (const [key, sheet] of Object.entries(this.pack.art)) this.register(key, sheet);
    for (const [key, sheet] of Object.entries(this.pack.guestSheets)) this.register(key, sheet);
    if (this.pack.views) {
      for (let i = 1; i < 4; i++) this.register("view-" + i, this.pack.views[i]);
    }
    const body = canvas(48, 80);
    this.bodyContext = body.getContext("2d");
    this.bodyContext.translate(8, 4);
    this.textures.addCanvas("stride", body);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => { this.reduceMotion = motion.matches; };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    this.events.once("shutdown", () => motion.removeEventListener("change", syncMotion));
    this.controls = bindInput(this);
    this.events.once("shutdown", () => this.controls.destroy());
    // The reservation bar also changes stage height when text wraps or the device rotates.
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width),
        h = Math.round(entry.contentRect.height);
      if (w && h && (w !== this.scale.width || h !== this.scale.height)) this.scale.resize(w, h);
    });
    observer.observe(this.game.canvas.parentElement);
    this.events.once("shutdown", () => observer.disconnect());
    this.scale.on("resize", this.resize, this);
    this.events.once("shutdown", () => this.scale.off("resize", this.resize, this));
    const unsubscribe = this.bus.on({
      "office:changed": () => this.refresh(),
      "floor:request": floor => this.enter(floor),
      "camera:overview": () => this.overview(),
      "camera:center": () => this.center(),
      "camera:zoom": factor => this.zoom(factor),
      "desk:visit": desk => this.visit(desk),
      "asset:preview": ({ key, sheet }) => this.tryAsset(key, sheet),
      "editor:active": active => { this.editing = active; },
      "layout:applied": ({ plans, floor }) => {
        this.plans = plans;
        this.enter(floor);
      },
    });
    this.events.once("shutdown", unsubscribe);
    this.project = point => this.screen(point);
    this.enter(1);
    this.bus.emit("scene:ready");
  }
  register(key, sheet, pose) {
    const texture = this.textures.addCanvas(key, sheet);
    const meta = pose ?? (key.startsWith("sit-") ? poses.sit : key.startsWith("view-") ? poses.stand : poses[key]);
    if (meta)
      for (let j = 0; j < meta.rows; j++)
        for (let i = 0; i < meta.cols; i++) {
          texture.add(j * meta.cols + i, 0, i * 32, j * 64, 32, 64);
        }
  }
  // Changes in the asset studio last until reload. Do not modify the saved pack.
  tryAsset(key, sheet) {
    const src = this.pack.art[key];
    const ctx = src.getContext("2d");
    ctx.clearRect(0, 0, src.width, src.height);
    ctx.drawImage(sheet, 0, 0);
    this.pack.supplied.add(key);
    (this.previewKeys ??= new Set()).add(key);
    this.pack.locked.delete(key);
    if (key === "idle" || key === "stand") this.previewStand = key === "stand";
    this.textures.get(key).refresh();
    if (!poses[key]) this.drawFloor();
    if (key === "stand" || key === "idle") {
      this.row = 0;
      this.path = [];
      this.arrive = null;
      this.seated = null;
      this.drawTrail();
    }
    this.refresh();
    this.center();
  }
  drawFloor() {
    this.backdrop?.destroy();
    if (this.textures.exists("background")) this.textures.remove("background");
    this.textures.addCanvas("background", background(this.map, this.pack.art, this.pack.supplied));
    this.backdrop = this.add.image(0, 0, "background").setOrigin(0).setDepth(-1);
  }
  enter(number, location = "start") {
    this.guests?.destroy(true);
    this.gait = newGait();
    this.bookingTrip = null;
    this.sittingSince = null;
    this.rise = null;
    this.waitRelease = false;
    this.children.removeAll(true);
    this.backdrop = null;
    this.map = this.plans[number - 1];
    this.camera.setBackgroundColor(floorColor[number]);
    this.position = { ...this.map[location] };
    if (this.office.repository.syncActor === "b" && location === "start") {
      const beside = { x: this.position.x + 96, y: this.position.y };
      if (lineClear(this.map, this.position, beside)) this.position = beside;
    }
    this.seated = null;
    this.arrive = null;
    this.path = [];
    this.row = 0;
    this.drawFloor();
    for (const o of this.map.furniture) {
      const [px, py] = pivot(o.key);
      const image = this.add.image(o.x, o.y, o.key);
      image.setOrigin(px / image.width, py / image.height);
      image.setDepth(o.y + (o.key.startsWith("kursi_") ? -10 : 4));
    }
    this.backrest = this.add.image(0, 0, "kursi_S").setCrop(0, 20, 48, 30).setVisible(false);
    this.accents = addAccents(this);
    this.outline = this.add.graphics().setDepth(4999);
    this.pointed = null;
    this.markers = this.add.graphics().setDepth(5000);
    this.guests = this.add.group();
    if (this.office.repository.syncActor) this.peer = new PeerActor(this);
    this.trail = this.add.graphics().setDepth(0);
    this.shadow = this.add.ellipse(0, 0, 32, 10, 0x493e45, 0.25).setScale(AVATAR_SCALE);
    this.avatar = this.add
      .sprite(0, 0, "idle", 0)
      .setOrigin(0.5, 60 / 64)
      .setScale(AVATAR_SCALE);
    this.refresh();
    this.lastView = null; // The new floor has its own DOM labels.
    this.bus.emit("floor:changed", this.map);
    this.follow = true;
    this.fit = false;
    this.camera.setZoom(this.defaultZoom());
    this.target = { ...this.position };
    if (location === "start") this.frameEntrance();
    this.updateView(1);
    this.updateActor(0, 0, 0, 0);
  }
  refresh() {
    if (!this.map) return;
    this.guests.clear(true, true);
    this.wardrobe ??= new Wardrobe(this);
    this.wardrobe.sync();
    this.markers.clear();
    const me = this.office.mine;
    if (this.bookingTrip && this.bookingTrip !== me) {
      this.bookingTrip = null;
      this.arrive = null;
      this.path = [];
      this.drawTrail();
    }
    if (this.seated && !this.seated.lounge && this.seated.id !== me) this.seated = null;
    for (const d of this.map.desks) {
      const mine = me === d.id,
        taken = this.office.desks[d.id];
      const tint = !this.office.ready ? 0x95a4ae : mine ? 0x3777de : taken ? 0xe77b52 : 0x10a477;
      const y = d.y - (d.key.startsWith("kubikel") ? 4 : 30);
      this.markers.fillStyle(0x473933, 0.25).fillCircle(d.x, y + 2, 8);
      this.markers.fillStyle(0xffffff).fillCircle(d.x, y, 8);
      this.markers.fillStyle(tint).fillCircle(d.x, y, 5.5);
      if (this.office.ready && taken && !mine && !this.peer) {
        const row = rowFor(d.x - d.seat.x, d.y - d.seat.y);
        const seatKey = this.wardrobe.guest(taken);
        const guest = this.add
          .image(d.seat.x, d.seat.y, seatKey, row * 4)
          .setOrigin(0.5, 51 / 64)
          .setScale(AVATAR_SCALE)
          .setDepth(d.seat.y);
        if (row === 3)
          this.guests.add(
            this.add
              .image(d.seat.x, d.seat.y, "kursi_S")
              .setCrop(0, 20, 48, 30)
              .setDepth(d.seat.y + 1),
          );
        guest.seatRow = row;
        guest.offsetMs = (d.x * 13 + d.y * 37) % 3620;
        this.guests.add(guest);
      }
    }
    this.wardrobe.prune();
  }
  // Frame desks as well as the lobby until the first movement or camera gesture.
  frameEntrance() {
    const { width, height } = this.scale;
    this.intro = true;
    this.follow = false;
    const narrow = width < 760;
    const z =
      height < 450
        ? clamp(width / 940, 0.53, 0.79)
        : narrow
          ? clamp(width / 645, 0.52, 0.85)
          : clamp(width / 1650, 0.69, 1.22);
    this.camera.setZoom(z);
    this.target.x = narrow ? this.position.x - (width * 0.26) / z : 992;
    this.target.y =
      this.map.floor === 1
        ? Math.max(930, Math.min(1140, 1472 - (height * 0.36) / z))
        : Math.min(790, this.position.y + (height * 0.18) / z);
  }
  resize() {
    if (!this.map) return;
    if (this.intro) this.frameEntrance();
    else if (this.fit) this.overview();
    else this.camera.setZoom(clamp(this.camera.zoom, this.minZoom(), 2.5));
  }
  minZoom() {
    return Math.min((this.scale.width - 18) / 1600, Math.max(100, this.scale.height - 170) / 1280, 1);
  }
  defaultZoom() {
    return this.scale.width < 680 ? 0.78 : clamp(this.scale.width / 1390, 0.86, 1.4);
  }
  overview() {
    this.intro = false;
    this.follow = false;
    this.fit = true;
    this.target = { x: 992, y: 832 };
    this.camera.setZoom(this.minZoom());
  }
  center() {
    this.follow = true;
    this.fit = false;
    this.camera.setZoom(this.defaultZoom());
  }
  pan(dx, dy) {
    this.intro = false;
    this.fit = this.follow = false;
    this.target.x -= dx / this.camera.zoom;
    this.target.y -= dy / this.camera.zoom;
    this.limit();
  }
  limit() {
    this.target.x = clamp(this.target.x, 192, 1792);
    this.target.y = clamp(this.target.y, 192, this.map.floor === 1 ? 1728 : 1472);
  }
  zoom(factor, point) {
    this.intro = false;
    const old = this.camera.zoom,
      z = clamp(old * factor, this.minZoom(), 2.5);
    this.fit = false;
    if (point) {
      this.follow = false;
      this.target.x += (point.x - this.scale.width / 2) * (1 / old - 1 / z);
      this.target.y += (point.y - this.scale.height / 2) * (1 / old - 1 / z);
      this.limit();
    }
    this.camera.setZoom(z);
  }
  updateView(t) {
    const cam = this.camera;
    if (this.follow) {
      if (this.intro) {
        this.intro = false;
        this.camera.setZoom(this.defaultZoom());
      }
      const p = this.position;
      this.target.x += (p.x - this.target.x) * t;
      this.target.y += (p.y - this.target.y) * t;
    }
    const { x, y } = this.target;
    const { width, height } = this.scale;
    const last = this.lastView;
    const remote = this.peer?.sprite.visible ? this.peer.sprite : null;
    const pose = remote && this.peer.mode;
    const desk = this.seated?.id ? this.seated : null;
    // Idle animation changes the sprite frame, not the projection of labels.
    if (last && last.x === x && last.y === y && last.zoom === cam.zoom &&
        last.width === width && last.height === height && last.follow === this.follow &&
        last.fit === this.fit && last.pointed === this.pointed && last.seated === this.seated &&
        last.ax === this.avatar.x && last.ay === this.avatar.y && last.scaleY === this.avatar.scaleY &&
        last.rx === remote?.x && last.ry === remote?.y && last.pose === pose) return;
    this.lastView = {
      x, y, zoom: cam.zoom, width, height, follow: this.follow, fit: this.fit,
      pointed: this.pointed, seated: this.seated, ax: this.avatar.x, ay: this.avatar.y, scaleY: this.avatar.scaleY,
      rx: remote?.x, ry: remote?.y, pose,
    };
    cam.centerOn(x, y);
    this.bus.emit("view:changed", {
      screen: this.project, avatar: this.screen(this.avatar), scaleY: this.avatar.scaleY,
      remote: remote && this.screen(remote), pose,
      seated: !!this.seated, desk,
      zoom: cam.zoom, width, height,
      follow: this.follow, fit: this.fit,
    });
  }
  screen(o) {
    return {
      x: Math.round((o.x - this.target.x) * this.camera.zoom + this.scale.width / 2),
      y: Math.round((o.y - this.target.y) * this.camera.zoom + this.scale.height / 2),
    };
  }
  world(p) {
    return {
      x: this.target.x + (p.x - this.scale.width / 2) / this.camera.zoom,
      y: this.target.y + (p.y - this.scale.height / 2) / this.camera.zoom,
    };
  }
  hover(p) {
    const o = p && this.world(p);
    const d = o && this.deskUnder(o);
    const lounge = o && !d && loungeAt(this.map, o.x, o.y);
    this.game.canvas.style.cursor = d || lounge ? "pointer" : "grab";
    if (this.pointed === d) return;
    this.pointed = d;
    const item = d && this.map.furniture.find(o => o.desk === d && o.key === d.key);
    outline(this.outline, item?.boxes);
    this.bus.emit("desk:hover", d);
  }
  deskUnder(o) {
    const desk = deskAt(this.map, o.x, o.y);
    if (desk || !this.office.ready) return desk;
    return this.map.desks.find(
      (d) =>
        this.office.desks[d.id] &&
        (this.office.mine !== d.id || this.seated === d) &&
        Math.abs(o.x - d.seat.x) < 17 &&
        o.y >= d.seat.y - 46 * AVATAR_SCALE &&
        o.y < d.seat.y,
    );
  }
  tap(p) {
    const o = this.world(p),
      m = this.map;
    this.hover(null);
    // Keep small status dots selectable on touch screens and when zoomed out.
    let d = this.deskUnder(o);
    if (!d) {
      let distance = 16 / this.camera.zoom;
      for (const desk of m.desks) {
        const gap = Math.hypot(desk.x - o.x, desk.y - (desk.key.startsWith("kubikel") ? 4 : 30) - o.y);
        if (gap < distance) {
          distance = gap;
          d = desk;
        }
      }
    }
    if (d) {
      this.bus.emit("desk:selected", d);
      return;
    }
    const [a, b, c, y] = m.stairBox;
    if (o.x >= a && o.x <= c && o.y >= b && o.y <= y) {
      this.toStairs();
      return;
    }
    const seat = loungeAt(m, o.x, o.y);
    if (seat) {
      if (this.seated?.item === seat.item && this.seated.x === seat.x && this.seated.y === seat.y) {
        this.seated = null;
        return;
      }
      const stand = approach(m, this.position, seat);
      if (!stand) return this.bus.emit("notice", "Akses ke tempat duduk terhalang.");
      this.walk(stand, () => {
        this.row = seat.row;
        this.seated = seat;
        this.bus.emit("notice", "Ketuk tempat duduk lagi untuk berdiri.");
      });
      return;
    }
    this.walk(o);
  }
  walk(goal, onArrival = null, tolerance = 18) {
    const path = route(this.map, this.position, goal, tolerance);
    if (!path) {
      this.bus.emit("notice", "Jalur terhalang. Pilih titik lain.");
      return;
    }
    this.seated = null;
    this.bookingTrip = null;
    this.arrive = onArrival;
    this.path = path;
    this.follow = true;
    if (this.fit) this.center();
    this.drawTrail();
  }
  drawTrail() {
    this.trail.clear().fillStyle(0x146758, 0.72);
    let p = this.position;
    for (const q of this.path) {
      const len = distance(p, q);
      for (let i = 12; i < len; i += 15)
        this.trail.fillCircle(p.x + ((q.x - p.x) * i) / len, p.y + ((q.y - p.y) * i) / len, 2.5);
      p = q;
    }
    if (this.path.length) this.trail.lineStyle(3, 0x146758, 0.9).strokeCircle(p.x, p.y, 9);
  }
  toStairs(desk = null) {
    const s = this.map.stair;
    this.walk({ x: s.x, y: s.y + 24 }, () => {
      this.enter(3 - this.map.floor, "arrival");
      if (desk) this.visit(desk);
    });
  }
  visit(d) {
    const own = this.office.mine === d.id;
    if (d.floor !== this.map.floor) {
      this.toStairs(d);
      if (own && this.path.length) this.bookingTrip = d.id;
      return;
    }
    const occupied = this.office.ready && this.office.desks[d.id] && this.office.mine !== d.id;
    const x = d.seat.x,
      y = d.seat.y;
    const dx = x - d.x,
      dy = y - d.y;
    // Stop next to a colleague, keeping their chair clear.
    const target = occupied ? { x: x + Math.sign(dx) * 36, y: y + Math.sign(dy) * 36 } : d.seat;
    this.walk(
      target,
      () => {
        this.row = rowFor(d.x - x, d.y - y);
        this.bookingTrip = null;
        if (this.office.ready && this.office.mine === d.id && distance(this.position, d.seat) < 10)
          this.seated = d;
        else if (!occupied && this.office.ready && this.office.desks[d.id] && this.office.mine !== d.id) {
          this.visit(d);
          return;
        }
        this.bus.emit("avatar:arrived", d.id);
      },
      occupied ? 68 : 16,
    );
    if (own && this.path.length) this.bookingTrip = d.id;
  }
  updateActor(time, dx, dy, dt, travel) {
    const p = this.seated?.lounge ? this.seated : this.position,
      g = this.gait;
    // Snap the body and planted feet on the same sprite grid at any camera zoom.
    const x = p.x / AVATAR_SCALE,
      y = p.y / AVATAR_SCALE;
    const moving = !this.seated && step(g, dx, dy, dt, travel, AVATAR_SCALE);
    if (moving) {
      this.row = g.row;
      feet(g, x, y);
    } else if (this.seated || this.previewStand || this.row !== g.row) {
      resetFeet(g);
    } else {
      g.moving = false;
      g.settle = Math.max(0, g.settle - dt * 14);
      for (const f of g.feet) f.planted = false;
    }
    const supplied = this.pack.supplied;
    let key = this.seated ? "sit" : moving ? g.mode : "idle";
    if (key === "run" && supplied.has("walk") && !supplied.has("run")) key = "walk";
    if (
      key === "idle" &&
      this.row === 0 &&
      supplied.has("stand") &&
      (this.previewStand || !supplied.has("idle"))
    )
      key = "stand";
    if (key === "idle" && this.pack.views && !this.previewStand && !supplied.has("idle"))
      key = "view-" + this.row;
    const index = Math.round(g.phase * 8) % 8;
    const rig = g.settle > 0 && this.pack.locked.has(g.mode) && (moving || key === "idle");
    if (rig) {
      const ctx = this.bodyContext;
      ctx.clearRect(-8, -4, 48, 80);
      legs(ctx, this.pack.model, g, index, false, this.wardrobe.look);
      // Keep the original pixel art above the belt. Only the legs need sub-frame contacts.
      ctx.drawImage(
        this.pack.art[g.mode],
        index * 32,
        this.row * 64,
        32,
        beltY(g.mode, index) + 1,
        0,
        0,
        32,
        beltY(g.mode, index) + 1,
      );
      if (this.avatar.texture.key !== "stride") this.avatar.setTexture("stride").setOrigin(0.5, 64 / 80);
    } else {
      const meta = poses[key] || poses.stand;
      const frame = meta.rows === 1 ? 0 : this.row * meta.cols + (moving ? index : restFrame(key, time));
      if (this.avatar.texture.key !== key || this.avatar.frame.name !== frame)
        this.avatar.setTexture(key, frame);
      this.avatar.setOrigin(0.5, (key === "sit" ? 51 : 60) / 64);
    }
    if (!this.seated) {
      if (this.sittingSince != null && this.lastLounge && !this.reduceMotion)
        this.rise = { x: this.avatar.x, y: this.avatar.y, time };
      this.sittingSince = null;
    } else {
      this.sittingSince ??= time;
      this.rise = null;
    }
    this.lastLounge = !!this.seated?.lounge;
    const local = this.lastLounge;
    const from = this.rise || this.position;
    const t = this.reduceMotion
      ? 1
      : this.rise
        ? clamp((time - this.rise.time) / 120, 0, 1)
        : this.seated
          ? clamp((time - this.sittingSince) / (local ? 210 : 150), 0, 1)
          : 1;
    const remaining = (1 - t) * (1 - t);
    const blend = local || this.rise ? remaining : 0;
    const drop = this.seated ? -8 * remaining : 0;
    const ax = rig ? Math.round(x) * AVATAR_SCALE : p.x,
      ay = rig ? Math.round(y) * AVATAR_SCALE : p.y;
    this.avatar
      .setPosition(ax + (from.x - ax) * blend, ay + (from.y - ay) * blend + drop)
      .setDepth(p.y + (local ? 5 : 0));
    if (this.rise && t === 1) this.rise = null;
    this.backrest.setVisible(!!this.seated && this.row === 3 && !this.seated.item?.key.startsWith("sofa"));
    if (this.backrest.visible) this.backrest.setPosition(p.x, p.y).setDepth(p.y + 6);
    this.shadow
      .setPosition(this.avatar.x, this.avatar.y + (this.seated ? 10 : -1) * AVATAR_SCALE)
      .setDepth(p.y - 1);
    this.peer?.update(time, dt);
    if (time >= (this.nextGuestUpdate || 0)) {
      this.nextGuestUpdate = time + 70;
      for (const guest of this.guests.getChildren()) {
        if (guest.seatRow == null) continue;
        const frame = guest.seatRow * 4 + restFrame("sit", time + guest.offsetMs);
        if (guest.frame.name !== frame) guest.setFrame(frame);
      }
    }
  }
  update(time, delta) {
    if (this.editing || document.hidden) return;
    this.accents(time);
    const p = this.position,
      x = p.x,
      y = p.y;
    const dt = Math.min(delta, 64) / 1000;
    this.controls.read(this.vector);
    const v = this.vector,
      speed = SPEED.run;
    if (v.y >= 0) this.waitRelease = false;
    let travel;
    if (v.x || v.y) {
      this.bookingTrip = null;
      this.seated = null;
      if (this.path.length) {
        this.path = [];
        this.arrive = null;
        this.drawTrail();
      }
      if (this.fit) this.center();
      this.follow = true;

      const n = Math.ceil((speed * dt) / 5) || 1;
      for (let i = 0; i < n; i++) {
        const nx = p.x + (v.x * speed * dt) / n,
          ny = p.y + (v.y * speed * dt) / n;
        if (this.map.clear(nx, p.y)) p.x = nx;
        if (this.map.clear(p.x, ny)) p.y = ny;
      }
      const s = this.map.stair;
      if (!this.waitRelease && v.y < 0 && p.y < s.y + 30 && Math.abs(s.x - p.x) < 35) {
        this.enter(3 - this.map.floor, "arrival");
        this.waitRelease = true;
        return;
      }
    } else if (this.path.length) {
      let remaining = speed * dt;
      while (this.path.length && remaining > 0) {
        const q = this.path[0],
          len = distance(p, q);
        if (len <= remaining) {
          Object.assign(p, q);
          remaining -= len;
          this.path.shift();
        } else {
          p.x += ((q.x - p.x) * remaining) / len;
          p.y += ((q.y - p.y) * remaining) / len;
          remaining = 0;
        }
      }
      travel = speed * dt - remaining;
      this.drawTrail();
      if (!this.path.length) {
        const arrive = this.arrive;
        this.arrive = null;
        arrive?.();
        if (p !== this.position) return;
        if (arrive) {
          resetFeet(this.gait);
          this.gait.row = this.row;
          this.updateActor(time, 0, 0, dt);
          this.updateView(1 - Math.exp(-dt * 13));
          return;
        }
      }
    }
    this.updateActor(time, p.x - x, p.y - y, dt, travel);
    this.updateView(1 - Math.exp(-dt * 13));
  }
}
