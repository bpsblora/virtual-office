import { makeSheet } from "../../art-source/motion.js";
import { canvas } from "../systems/art.js";
import { prepare } from "./fabric.js";
import { normalizeAvatar } from "./model.js";
import { appearanceKey } from "./avatar-config.js";

const modes = ["idle", "walk", "run", "sit", "stand"];
function copy(sheet) {
  const result = canvas(sheet.width, sheet.height);
  result.getContext("2d").drawImage(sheet, 0, 0);
  return result;
}

// Keep Phaser's frame registrations and the actor's current gait and path intact.
export class Wardrobe {
  constructor(scene) {
    this.scene = scene;
    this.key = "";
    this.guests = new Map();
  }
  sync() {
    const scene = this.scene,
      { pack, office } = scene;
    const key = office.avatar ? appearanceKey("actor", office.avatar) : "";
    if (key === this.key) return;
    if (!this.key) {
      this.original = {
        model: pack.model,
        locked: new Set(pack.locked),
        supplied: new Set(pack.supplied),
        stand: scene.previewStand,
        art: Object.fromEntries(modes.map((k) => [k, copy(pack.art[k])])),
      };
      if (!scene.textures.exists("sit-default")) scene.register("sit-default", copy(pack.art.sit));
    }
    const base = this.original;
    const look = office.avatar ? prepare(office.avatar) : null;
    pack.model = look?.kind ?? base.model;
    pack.locked = look ? new Set(["walk", "run"]) : base.locked;
    scene.previewStand = look ? false : base.stand;
    for (const mode of modes) {
      const dst = pack.art[mode],
        ctx = dst.getContext("2d");
      const sheet = look
        ? mode === "stand"
          ? pack.art.idle
          : makeSheet(look.kind, mode, look)
        : base.art[mode];
      ctx.clearRect(0, 0, dst.width, dst.height);
      ctx.drawImage(sheet, 0, 0);
      scene.textures.get(mode).refresh();
      if (look || base.supplied.has(mode)) pack.supplied.add(mode);
      else pack.supplied.delete(mode);
    }
    this.look = look;
    this.key = key;
    if (!look) this.original = null;
  }
  // Only cache seated sheets that are still visible on this floor.
  guest(data) {
    const scene = this.scene;
    if (!data.a || typeof data.a !== "object") {
      const alt = "sit-" + data.model;
      if (scene.office.demo && scene.textures.exists(alt)) return alt;
      return this.look ? "sit-default" : "sit";
    }
    const config = normalizeAvatar(data.a);
    const key = appearanceKey("sit", config);
    let slot = this.guests.get(key);
    if (!slot) {
      const look = prepare(config);
      slot = { name: "sit-profile-" + Phaser.Utils.String.UUID() };
      scene.register(slot.name, makeSheet(look.kind, "sit", look));
      this.guests.set(key, slot);
    }
    slot.used = true;
    return slot.name;
  }
  prune() {
    for (const [key, slot] of this.guests) {
      if (!slot.used) {
        this.scene.textures.remove(slot.name);
        this.guests.delete(key);
      } else slot.used = false;
    }
  }
}
