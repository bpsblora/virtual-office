import { haircut, unpackAvatar } from "./avatar-config.js";
export const OUTFIT_SETS = [
  { shape: "kemeja", shirt: 0x1f2f5a, pants: 0xd9c7a3 },
  { shape: "pdh", shirt: 0xf4f4f0, pants: 0x3a3d43 },
  { shape: "seragam", shirt: 0xf26b1d, pants: 0x1b1d22 },
  { shape: "kemeja", shirt: 0xf4f4f0, sarong: "plaid" },
  { shape: "kemeja", shirt: 0x16181d, sarong: "batik" },
  { shape: "batik" },
  { shape: "kaos" },
  { shape: "hoodie" },
  { shape: "kemeja", shirt: 0xf5f5f1, pants: 0x262832 },
];

export function bottomStyle(config) {
  return ["long", "short", "skirt", "sarong"].includes(config.bottom)
    ? config.bottom
    : OUTFIT_SETS[config.outfit]?.sarong
      ? "sarong"
      : "long";
}

export function bottomColor(config) {
  if (Number.isInteger(config.bottomColor)) return config.bottomColor;
  const set = OUTFIT_SETS[config.outfit];
  if (bottomStyle(config) === "sarong" && set?.sarong) return set.sarong === "batik" ? 0xffffff : 0x3a6ea5;
  return set?.pants ?? config.pants ?? 0x3b4a63;
}

export const PAL = {
  skin: [0xffe0bd, 0xf1c27d, 0xe0ac69, 0xc68642, 0xa0693b, 0x8d5524, 0x6b3f1f, 0x4a2c17],
  hair: [
    0x111111, 0x2b1d14, 0x4a2f1b, 0x6b3e1d, 0x8b5a2b, 0xb5651d, 0xc9a227, 0xe6c35c, 0xb83232, 0xd45d8d,
    0x8e44ad, 0x2f80ed, 0x27ae60, 0x7f8c8d, 0xbdc3c7, 0xf5f5f5,
  ],
  shirt: [
    0xe74c3c, 0xe67e22, 0xf1c40f, 0x2ecc71, 0x27ae60, 0x1abc9c, 0x3498db, 0x2f80ed, 0x1e3a8a, 0x9b59b6,
    0xe91e63, 0xff8fab, 0xffffff, 0xbdc3c7, 0x7f8c8d, 0x34495e, 0x0f766e, 0x92400e, 0x111827, 0xf7941d,
    0xb89b6b, 0x9c6b3f, 0xe8e2d0, 0x4b5563,
  ],
  pants: [
    0x3b4a63, 0x1f2937, 0x111827, 0x6b7280, 0x9ca3af, 0xd1d5db, 0x92400e, 0x78350f, 0x1e3a8a, 0x0f766e,
    0x7c2d12, 0xf5f5f5,
  ],
};
export const FIGURES = [
  ["Pria · pendek", false, 0],
  ["Pria · panjang", false, 1],
  ["Wanita · bob", true, 2],
  ["Wanita · panjang", true, 3],
  ["Wanita · hijab", true, 0, true],
];
export const styleFor = (cut) => (cut === 1 || cut === 3 ? 1 : 0);
export const UNIFORMS = [
  [8, "Kantor putih", "Kemeja putih", 1],
  [0, "Kemeja kantor", "Kemeja navy", 1],
  [1, "PDH", "Dinas harian", 0],
  [2, "Seragam", "Oranye", 0],
  [5, "Batik", "Batik biru", 1],
  [3, "Sarung putih", "Kemeja putih", 1],
  [4, "Sarung batik", "Kemeja hitam", 1],
];
export function uniform(id, sleeve, topOnly = false) {
  const set = OUTFIT_SETS[id];
  if (topOnly) return { outfit: id, sleeve, topColor: set.shirt ?? 0x28557a };
  return {
    outfit: id,
    sleeve,
    topColor: set.shirt ?? 0x28557a,
    bottom: set.sarong ? "sarong" : "long",
    bottomColor: set.pants ?? (id === 4 ? 0xffffff : id === 3 ? 0x3a6ea5 : 0x262832),
    pattern: id === 4 ? 1 : 0,
  };
}

export const statuses = ["", "Fokus Kerja", "Istirahat Kopi", "Dinas Luar", "Butuh Diskusi"];
const int = (x, min, max, def) => (Number.isInteger(x) && x >= min && x <= max ? x : def);
const color = (x, def) => int(x, 0, 0xffffff, def);
export function avatarModel(c) {
  return c.style === 3 ? "hijab" : c.characterType.startsWith("female") ? "wanita" : "pria";
}
export function identify(c, female) {
  const length = c.style === 1 ? "long" : "short";
  c.characterType = female ? "female-" + (c.style === 3 ? "hijab" : length) : "male-" + length;
}
export function normalizeAvatar(raw, model = "pria") {
  const c = unpackAvatar(raw) || {},
    first = !raw || !Object.keys(c).length;
  const covered = c.style === 3 || c.characterType === "female-hijab" || (first && model === "hijab");
  const woman = covered || String(c.characterType || "").startsWith("female") || (first && model !== "pria");
  const cut = first && woman ? 3 : int(haircut(c), 0, 3, 0);
  const outfit = int(c.outfit, -1, 8, first ? 8 : -1),
    set = OUTFIT_SETS[outfit];
  const shirt = color(c.shirt, 0x2f80ed),
    pants = color(c.pants, 0x3b4a63);
  const topColor = color(c.topColor, set?.shirt ?? (outfit === 5 ? 0x28557a : shirt));
  const result = {
    skin: color(c.skin, covered ? 0xedac7a : woman ? 0xffcb96 : 0xffbd87),
    hair: color(covered && c.wrapColor == null ? null : c.hair, woman ? 0x67374a : 0x494154),
    shirt,
    pants,
    cut,
    style: covered ? 3 : styleFor(cut),
    outfit,
    topColor,
    sleeve: int(c.sleeve, 0, 2, first && covered ? 1 : 0),
    bottom: first && woman ? "skirt" : bottomStyle(c),
    bottomColor: color(bottomColor(c), 0x354664),
    wrapColor: color(c.wrapColor, covered ? color(c.hair, 0x1b596b) : 0x1b596b),
    wrap: int(c.wrap, 0, 1, outfit === 8 ? 0 : 1),
    pattern: int(c.pattern, 0, 1, outfit === 4 ? 1 : 0),
    glasses: !!c.glasses,
    face: int(c.face, 0, 2, 0),
    mood: int(c.mood, 0, 2, 0),
    shoe: int(c.shoe, 0, 1, 0),
    shoeColor: color(c.shoeColor, 0x2b3444),
    watch: !!c.watch,
    cap: !!(c.cap ?? c.style === 2),
    hatColor: color(c.hatColor, first ? 0x34495e : topColor),
    lanyard: !!(c.lanyard ?? outfit === 8),
    card: !!(c.card ?? outfit === 8),
    status: statuses.includes(c.status) ? c.status : "",
  };
  identify(result, woman);
  if (typeof c.note?.text === "string" && typeof c.note.desk === "string" && typeof c.note.day === "string") {
    result.note = { desk: c.note.desk, day: c.note.day, text: c.note.text.slice(0, 48) };
  }
  return result;
}
export const hex = (n) => "#" + n.toString(16).padStart(6, "0");
export function noteFor(raw, desk, day) {
  const note = raw?.note;
  return desk && note?.desk === desk && note.day === day && typeof note.text === "string"
    ? note.text.slice(0, 48)
    : "";
}
