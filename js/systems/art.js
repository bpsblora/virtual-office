import { strips, sampleStrip } from "./architecture.js";
// Temporary pixel models for scale, collision and animation tests.
// Every key can be replaced independently from assets/pack.json.
export const poses = {
  stand: { name: "Pose awal", cols: 1, rows: 1, fps: 1 },
  idle: { name: "Diam", cols: 4, rows: 4, fps: 4 },
  walk: { name: "Jalan", cols: 8, rows: 4, fps: 9 },
  run: { name: "Lari kecil", cols: 8, rows: 4, fps: 13 },
  sit: { name: "Duduk", cols: 4, rows: 4, fps: 3 },
};

export const tiles = [
  "parket",
  "karpet-biru",
  "karpet-hijau",
  "karpet-ungu",
  "karpet-merah",
  "ubin",
  "rumput",
];
export const specs = {};
for (const [key, p] of Object.entries(poses)) specs[key] = [p.cols * 32, p.rows * 64];
for (const tile of tiles) specs[tile] = [32, 32];
tiles.push(...Object.keys(strips));
Object.assign(specs, strips, {
  tanaman: [64, 96],
  lemari: [96, 128],
  rak_dokumen: [96, 128],
  server: [96, 128],
  rak_meja_kecil: [64, 128],
  kamar_mandi: [128, 128],
  sofa: [160, 96],
  "meja-kopi": [96, 96],
  meja_kosong_y: [128, 160],
  "tangga-1": [96, 320],
  "tangga-2": [320, 320],
});
for (const d of ["N", "S", "E", "W"]) {
  specs["kursi_" + d] = [48, 64];
  for (const k of ["meja", "meja_kosong", "meja_kecil", "meja_lebar"])
    specs[k + "_" + d] = k === "meja_lebar" ? [160, 160] : [96, 128];
}
for (let i = 0; i < 4; i++) for (const k of ["kubikel", "kubikel_kosong"]) specs[k + "_k" + i] = [128, 160];

export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").imageSmoothingEnabled = false;
  return c;
}

export function paint(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
}

export function sampleCharacter(key) {
  const meta = poses[key],
    c = canvas(...specs[key]),
    ctx = c.getContext("2d"),
    r = paint(ctx);
  const ink = "#273442",
    hair = "#3e3843",
    light = "#64515a",
    skin = "#f9bb86",
    shadow = "#d38059";
  for (let row = 0; row < meta.rows; row++)
    for (let i = 0; i < meta.cols; i++) {
      const side = row === 1 || row === 2,
        back = row === 3,
        sit = key === "sit",
        moving = key === "walk" || key === "run";
      const leg = moving ? Math.round(Math.sin((i * Math.PI) / 4) * (key === "run" ? 5 : 3)) : 0;
      const lift = moving ? Math.round(Math.abs(leg) * 0.62) : i === 2 ? 1 : 0;
      ctx.save();
      ctx.translate(i * 32 + 16, row * 64 + 60);
      if (row === 1) ctx.scale(-1, 1);
      for (const k of [-1, 1]) {
        const x = (side ? k * (leg + 2) : k * 4) - 3,
          y = sit ? -6 : Math.min(k * leg, 0);
        r(x, -16 - lift, 6, 16 + lift + y, ink);
        r(x + 1, -15 - lift, 4, 11 + lift + y, "#425578");
        r(x + 1, y - 4, side ? 7 : 5, 4, ink);
        r(x + 2, y - 3, 4, 1, "#7e7990");
      }
      ctx.translate(0, (sit ? 3 : 0) - lift);
      r(side ? -7 : -9, -29, side ? 14 : 18, 17, ink);
      r(side ? -6 : -8, -29, side ? 12 : 16, 15, "#73a9b6");
      r(side ? -5 : -7, -28, side ? 10 : 14, 12, "#eaf5ec");
      if (!side && !back) {
        r(-1, -28, 2, 12, "#94c4be");
        r(-5, -28, 2, 4, "#237a79");
        r(3, -28, 2, 4, "#237a79");
        r(-3, -24, 6, 2, "#237a79");
        r(-2, -22, 5, 6, "#21706e");
        r(-1, -21, 3, 3, "#ffcf69");
      }
      for (const k of side ? [1] : [-1, 1]) {
        const ax = side ? -2 - leg : k * 9 - 2,
          ay = side ? 0 : (k * leg) / 2;
        r(ax - 1, -26 + ay, 6, 13, ink);
        r(ax, -25 + ay, 4, 7, "#bbe0dc");
        r(ax, -25 + ay, 3, 5, "#fffaf0");
        r(ax, -18 + ay, 4, 4, skin);
      }
      r(-9, -47, 18, 19, ink);
      r(-11, -44, 22, 13, ink);
      r(-8, -30, 16, 4, ink);
      r(-7, -36, 15, 9, shadow);
      r(-10, -43, 20, 12, skin);
      r(-8, -37, 17, 9, skin);
      r(-12, -37, 3, 5, shadow);
      r(9, -37, 3, 5, shadow);
      if (!back) {
        for (const x of side ? [6] : [-6, 4]) {
          r(x, -36, 2, i === 3 && !moving ? 1 : 4, ink);
          r(x - 1, -39, 4, 1, hair);
          r(x - 1, -32, 3, 1, "#ec9969");
        }
        r(side ? 8 : -1, -30, 3, 1, "#ad5a52");
      }
      r(-8, -53, 16, 3, ink);
      r(-10, -51, 20, 4, ink);
      r(-12, -48, 24, 9, ink);
      r(-12, -42, 3, 7, ink);
      r(-9, -50, 18, 8, hair);
      r(-7, -52, 14, 4, hair);
      r(-11, -47, 22, 7, hair);
      r(-10, -48, 4, 2, light);
      r(-7, -50, 6, 2, light);
      r(1, -50, 3, 1, light);
      r(-9, -45, 5, 1, light);
      if (back) {
        r(-11, -42, 22, 12, ink);
        r(-10, -43, 20, 11, hair);
        r(-7, -32, 14, 3, ink);
      } else if (side) {
        r(-11, -42, 12, 11, ink);
        r(-10, -43, 10, 9, hair);
        r(1, -37, 3, 5, shadow);
        r(1, -37, 2, 3, skin);
        r(5, -43, 7, 3, hair);
      } else {
        r(9, -40, 2, 5, ink);
        r(-8, -42, 6, 4, hair);
        r(-8, -39, 4, 2, hair);
        r(5, -42, 5, 3, hair);
        r(-1, -41, 4, 3, ink);
      }
      ctx.restore();
    }
  return c;
}

function tileArt(key, c) {
  const r = paint(c.getContext("2d"));
  const colors = ["#efca93", "#a7cbd3", "#a6ccb6", "#c5c3dc", "#e6bfba", "#f6e5c6", "#84bf86"];
  r(0, 0, 32, 32, colors[tiles.indexOf(key)]);
  r(0, 0, 32, 1, "#63445714");
  r(0, 1, 32, 1, "#fff8cc40");
  if (key === "parket") {
    r(0, 16, 32, 1, "#b27f5355");
    r(0, 17, 32, 1, "#fff1ba55");
    r(0, 0, 32, 16, "#fff3cc23");
    r(3, 5, 16, 1, "#b6744618");
    r(14, 25, 10, 1, "#fff6cc44");
  } else if (key !== "rumput") {
    r(0, 0, 1, 32, "#36405314");
    r(1, 0, 1, 32, "#fff7df42");
    if (key !== "ubin") for (let i = 0; i < 32; i += 4) r(i, 0, 1, 32, "#fff5f214");
  }
  return c;
}

const outline = "#58454b",
  edge = "#926245",
  wood = "#daa065",
  top = "#f7c981";
function model(key, c, boxes) {
  const ctx = c.getContext("2d");
  ctx.translate(
    c.width / 2,
    c.height - Math.min(c.height / 2, key.startsWith("meja") || key.startsWith("kubikel") ? 64 : 32),
  );
  ctx.scale(2, 2);
  const r = paint(ctx);
  const slab = (x, y, w, h, fill, trim = outline) => {
    r(x, y + 1, w, h - 2, trim);
    r(x + 1, y, w - 2, h, trim);
    r(x + 1, y + 1, w - 2, h - 2, fill);
    r(x + 2, y + 1, w - 4, 1, "#ffffff55");
  };
  function leaves(x, y) {
    for (const [a, b, fg, bg] of [
      [-4, -9, "#83bf6b", "#287864"],
      [0, -12, "#b9d969", "#408b58"],
      [5, -8, "#69b86d", "#297260"],
      [-6, -4, "#81ca7b", "#237464"],
      [1, -5, "#5cad68", "#225e4e"],
      [6, -3, "#b9d067", "#358556"],
      [-1, 0, "#87c662", "#296249"],
    ]) {
      r(x + a - 2, y + b - 2, 6, 7, bg);
      r(x + a - 3, y + b, 8, 3, bg);
      r(x + a - 2, y + b - 2, 5, 4, fg);
      r(x + a - 1, y + b - 2, 2, 2, "#fff5a973");
    }
  }
  if (key === "tanaman") {
    slab(-7, -7, 15, 12, "#c77655");
    r(-5, -4, 8, 7, "#ed9d60");
    slab(-8, -9, 17, 5, "#ffbc76");
    leaves(0, -10);
  } else if (key.startsWith("kursi_")) {
    r(-8, 3, 17, 4, "#47354433");
    r(-7, 4, 14, 2, outline);
    r(-1, -3, 3, 8, outline);
    slab(-8, -6, 16, 11, "#35626e");
    r(-6, -5, 12, 6, "#6599a0");
    const side = key.endsWith("E") ? 5 : key.endsWith("W") ? -8 : -8;
    const isSide = key.endsWith("E") || key.endsWith("W");
    slab(side, key.endsWith("S") ? -5 : -13, isSide ? 5 : 16, 10, "#37607a");
    r(side + 1, key.endsWith("S") ? -3 : -11, isSide ? 3 : 14, 4, "#6ba5b6");
  } else if (key === "sofa") {
    slab(-33, -17, 66, 30, "#2c635e");
    slab(-32, -19, 64, 16, "#47897b");
    for (const x of [-28, -9, 10]) {
      slab(x, -17, 19, 13, "#80b9a1", "#35645b");
      slab(x, -5, 19, 12, "#67aa91", "#345b54");
    }
    for (const x of [-33, 28]) slab(x, -9, 6, 17, "#8fc1a6", "#365756");
    slab(-26, -11, 9, 10, "#ffc15c", edge);
    slab(17, -11, 9, 10, "#fff1cd", edge);
  } else if (key === "kamar_mandi") {
    slab(-13, -20, 26, 31, "#bfd2d2");
    slab(-13, -22, 26, 11, "#fff8eb");
    slab(-10, -11, 20, 18, "#ffffff");
    slab(-7, -8, 14, 12, "#add6e4");
  } else if (["rak_dokumen", "rak_meja_kecil", "server", "lemari"].includes(key)) {
    const w = key === "rak_meja_kecil" ? 13 : 20;
    slab(-w, -38, w * 2, 45, key === "server" ? "#3f4960" : wood);
    for (let i = 0; i < 3; i++) {
      const y = -29 + 11 * i;
      if (key === "lemari") slab(-w + 2, y, w * 2 - 4, 11, top, edge);
      else if (key === "server") {
        slab(-w + 2, y, w * 2 - 4, 9, "#192a40");
        r(-15, y + 3, 14, 2, "#597396");
        r(11, y + 2, 3, 3, "#75efa6");
      } else {
        r(-w + 2, y, w * 2 - 4, 9, "#854e44");
        for (let j = -w + 3; j < w - 4; j += 4) {
          r(j, y + 1, 3, 8, ["#e7a552", "#6cb4af", "#f3dba9", "#d47f72", "#6091bf"][(j + w + i) % 5]);
          r(j, y + 2, 3, 1, "#ffffffaa");
        }
      }
    }
    slab(-w, -38, w * 2, 8, key === "server" ? "#75839b" : top);
  } else {
    // A footprint is relative to the object's pivot. A cubicle uses two arms.
    for (const [a, b, w, h] of boxes) {
      const x = Math.round((a - w / 2) / 2),
        y = Math.round((b - h / 2) / 2),
        u = Math.round(w / 2),
        v = Math.round(h / 2);
      slab(x, y - 3, u, v + 5, edge);
      slab(x, y - 6, u, v + 4, wood);
      slab(x, y - 7, u, v + 2, top);
      r(x + 2, y - 4, u - 4, v - 4, "#ffe4ae");
      r(x + 3, y - 2, u - 7, 1, "#fff4cc");
      if (key.startsWith("kubikel")) {
        const k = Number(key.at(-1));
        if (w > h) slab(x, y + (k === 1 || k === 2 ? v - 12 : -11), u, 6, "#57938d");
        else slab(x + (k < 2 ? -1 : u - 3), y - 9, 4, v + 3, "#57938d");
      }
    }
    if (key === "meja-kopi") {
      slab(-11, -9, 10, 7, "#5c93ac");
      r(-10, -8, 8, 4, "#fff0cb");
      slab(4, -12, 6, 8, "#fff0cb");
      r(5, -11, 4, 3, edge);
    } else if (!key.includes("kosong")) {
      if (key.startsWith("kubikel"))
        ctx.translate([2, 2, -2, -2][key.at(-1)], [-18, 18, 18, -18][key.at(-1)]);
      slab(-5, -6, 10, 4, "#6c6f81");
      r(-2, -10, 4, 7, "#394454");
      slab(-10, -18, 20, 13, "#273a51", "#28354c");
      r(-8, -16, 16, 9, "#41779b");
      r(-7, -15, 13, 1, "#99d9e3");
      r(-7, -13, 6, 1, "#6aadb9");
      r(-7, -11, 10, 1, "#6aadb9");
      slab(-8, -2, 15, 5, "#f5edd9");
      r(-6, 0, 10, 1, "#9ca1a3");
    } else {
      slab(-7, -9, 9, 9, "#fffcef", wood);
      r(-5, -7, 5, 1, "#7093a4");
      r(-5, -5, 4, 1, "#7093a4");
    }
  }
  return c;
}

export function pivot(key) {
  const [w, h] = specs[key];
  if (key.startsWith("tangga-")) return [w / 2, h];
  if (key.includes("-r")) return [w / 2, 144];
  return [w / 2, h - Math.min(h / 2, key.startsWith("meja") || key.startsWith("kubikel") ? 64 : 32)];
}

export function artwork(key, colliders) {
  if (poses[key]) return sampleCharacter(key);
  const c = canvas(...specs[key]);
  if (strips[key]) return sampleStrip(key, c, paint(c.getContext("2d")));
  if (tiles.includes(key)) return tileArt(key, c);
  if (key.startsWith("tangga-")) {
    const r = paint(c.getContext("2d")),
      down = key === "tangga-2",
      width = c.width;
    r(0, 46, width, 274, "#493f48");
    r(3, 50, width - 6, 256, "#564a53");
    for (let i = 0; i < 11; i++) {
      const y = 56 + i * 24;
      r(5, y, 84, 19, down ? ["#77615a", "#a17a63", "#c69671"][Math.min(2, Math.floor(i / 3))] : wood);
      r(5, y + 16, 84, 3, top);
    }
    if (down) {
      for (let i = 0; i < 9; i++) {
        r(90 + 25 * i, 56, 22, 74, "#946e59");
        r(90 + 25 * i, 56, 4, 74, top);
      }
      for (let i = 0; i < 6; i++) {
        r(232, 130 + 26 * i, 78, 22, "#745e54");
        r(232, 130 + 26 * i, 78, 3, wood);
      }
      for (let x = 91; x < width; x += 24) r(x, 272, 5, 48, outline);
      r(88, 269, width - 88, 9, outline);
      r(90, 269, width - 90, 4, top);
    }
    for (const x of [0, 86]) {
      r(x, 46, 10, 274, outline);
      r(x + 2, 46, 6, 270, wood);
    }
    return c;
  }
  return model(key, c, colliders[key] || []);
}
