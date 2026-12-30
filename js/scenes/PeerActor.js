import { makeSheet } from "../../art-source/motion.js";
import { poses } from "../systems/art.js";
import { AVATAR_SCALE, newGait, restFrame, step } from "../systems/gait.js";
import { lineClear } from "../systems/plan.js";
import { loungeAt } from "../systems/seats.js";

// A position at a chair is a rendering hint only. Desk ownership still comes from HTTP.
export function peerSeat(map, office, frame) {
  if (frame.seat === "desk") {
    const owner = "sync-" + frame.peer.slice(-1);
    return office.ready && map.desks.find(d => office.desks[d.id]?.id === owner &&
      Math.hypot(d.seat.x - frame.x, d.seat.y - frame.y) < 10);
  }
  if (!frame.seat) return null;
  const [x, y] = frame.seat;
  const seat = loungeAt(map, x, y);
  return seat?.x === x && seat.y === y && seat.row === frame.row ? seat : null;
}

// Interpolate between consecutive samples only. Do not cut through walls, predict
// past a stop, or animate a long jump when resuming from a disconnected window.
export function interpolate(map, from, to, elapsed) {
  if (!from || elapsed >= 100 || Math.hypot(from.x - to.x, from.y - to.y) > 64 ||
      !lineClear(map, from, to)) return to;
  const t = Math.max(0, elapsed / 100);
  const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t;
  return map.clear(x, y) ? { x, y } : to;
}

export class PeerActor {
  constructor(scene) {
    this.scene = scene;
    this.gait = newGait();
    // Public demo artwork only. Never reuse the local user's customized texture.
    for (const key of ["idle", "walk", "run", "sit"]) {
      if (!scene.textures.exists("peer-" + key))
        scene.register("peer-" + key, makeSheet("pria", key), poses[key]);
    }
    this.shadow = scene.add.ellipse(0, 0, 32, 10, 0x493e45, 0.22).setScale(AVATAR_SCALE);
    this.sprite = scene.add.sprite(0, 0, "peer-idle", 0).setScale(AVATAR_SCALE);
    this.back = scene.add.image(0, 0, "kursi_S").setCrop(0, 20, 48, 30);
    this.hide();
  }
  hide() {
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
    this.back.setVisible(false);
    this.frame = this.point = null;
  }
  update(time, dt) {
    const { map, office, reduceMotion } = this.scene;
    const repo = office.repository;
    repo.publish(map, this.scene.position, this.scene.row, this.scene.seated, time);
    const frame = repo.remote;
    if (!frame || frame.floor !== map.floor || !map.clear(frame.x, frame.y)) {
      if (this.frame) this.hide();
      return;
    }
    if (this.frame !== frame) {
      this.from = this.point;
      // Advance on the first draw too, avoiding a one-frame idle pose at each sample.
      this.started = time - dt * 1000;
      this.frame = frame;
    }
    const prev = this.point;
    const p = this.point = interpolate(map, this.from, frame, reduceMotion ? 100 : time - this.started);
    const seat = p === frame && peerSeat(map, office, frame);
    const moving = !seat && prev && step(this.gait, p.x - prev.x, p.y - prev.y, dt, undefined, AVATAR_SCALE);
    const mode = seat ? "sit" : moving ? this.gait.mode : "idle";
    const index = moving ? Math.round(this.gait.phase * 8) % 8 : restFrame(mode, time);
    const number = frame.row * poses[mode].cols + index;
    if (this.mode !== mode || this.sprite.frame.name !== number) this.sprite.setTexture("peer-" + mode, number);
    const { x, y } = seat || p;
    if (this.sprite.visible && this.mode === mode && this.sprite.x === x && this.sprite.y === y &&
        this.row === frame.row) return;
    this.row = frame.row;
    this.mode = mode;
    this.sprite.setVisible(true).setOrigin(0.5, (seat ? 51 : 60) / 64)
      .setPosition(x, y).setDepth(y + (seat?.lounge ? 5 : 0) - 0.1);
    this.shadow.setVisible(true).setPosition(x, y + (seat ? 10 : -1) * AVATAR_SCALE).setDepth(y - 1);
    this.back.setVisible(!!seat && frame.row === 3 && !seat.item?.key.startsWith("sofa"));
    if (this.back.visible) this.back.setPosition(x, y).setDepth(y + 6);
  }
}
