import { brush, ink, dark, wood, honey, light, cream, mint } from "./pixels.js";
import { pivot } from "../js/systems/art.js";
const teal = "#31646a",
  jade = "#578e81",
  pine = "#223c4b",
  sky = "#7abac4",
  slate = "#425169",
  paper = "#fffae4",
  red = "#d75f46",
  gold = "#f9b84b";
export function drawObject(key, colliders) {
  const { ctx, c, w, h, r, box, panel, diamond } = brush(key);
  const [px, py] = pivot(key);
  ctx.translate(px, py);
  function book(x, y, color) {
    box(x, y, 13, 15, paper, dark);
    r(x + 1, y + 1, 11, 11, color);
    r(x + 2, y + 1, 1, 10, "#ffffff66");
    r(x + 5, y + 3, 6, 2, cream);
  }
  function mug(x, y) {
    r(x + 1, y + 6, 11, 3, "#5e384c55");
    box(x + 6, y + 1, 5, 5, paper, dark);
    box(x, y, 9, 9, cream, dark);
    r(x + 1, y + 1, 7, 4, paper);
    r(x + 2, y + 2, 5, 2, wood);
    r(x + 6, y + 5, 2, 3, "#caa684");
  }
  function leaves(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    panel(-9, -9, 18, 14, honey, light, wood);
    panel(-11, -11, 22, 6, "#e78853", cream, wood);
    r(-8, -10, 16, 2, dark);
    r(-7, -5, 3, 8, light);
    r(-3, -1, 9, 1, "#ecb56b");
    for (const [dx, dy, dir] of [
      [-8, -23, -1],
      [8, -20, 1],
      [1, -30, 1],
      [-3, -24, -1],
      [5, -15, 1],
      [-5, -13, -1],
      [0, -19, 1],
    ]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.scale(dir, 1);
      for (let i = 0; i < 7; i++) {
        const a = [2, 4, 5, 6, 6, 5, 3][i];
        r(2 - i * 0.7 - a, -6 + i * 2, 2 * a, 3, "#235a4e");
        r(2 - i * 0.7 - a + 1, -6 + i * 2, a + 1, 2, "#69ad50");
        if (i < 5) r(3 - i * 0.7, -6 + i * 2, 2, 2, "#bad963");
        if (i < 3) r(1 - i * 0.7 - a + 1, -6 + i * 2, a, 1, "#95c853");
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function keyboard(x, y) {
    box(x, y, 24, 9, "#f3eacb", dark);
    for (let i = 2; i < 22; i += 3) {
      r(x + i, y + 2, 2, 1, "#928983");
      r(x + i, y + 4, 2, 1, "#928983");
    }
    r(x + 7, y + 6, 10, 1, "#bfad95");
    box(x + 26, y, 5, 7, paper, dark);
  }
  function monitor(x, y, dir) {
    ctx.save();
    ctx.translate(x, y);
    const side = dir === "E" || dir === "W";
    if (side && dir === "W") ctx.scale(-1, 1);
    r(-11, 0, 24, 4, "#482f4850");
    panel(-9, -4, 18, 6, slate, "#8299a6", pine);
    panel(-3, -14, 6, 13, slate, "#9aadad", pine);
    if (!side) {
      panel(-16, -24, 32, 21, slate, "#8aa0b5", pine);
      if (dir === "S") {
        r(-14, -22, 28, 16, "#244567");
        r(-13, -21, 26, 2, sky);
        for (let j = 0; j < 4; j++) {
          r(-12, -17 + j * 3, 2, 1, red);
          r(-9, -17 + j * 3, [9, 12, 6, 8][j], 1, mint);
        }
        for (let j = 0; j < 3; j++) r(4 + j * 3, -11 - j * 3, 2, 4 + j * 3, j === 2 ? gold : sky);
      } else {
        r(-12, -21, 24, 12, "#50647a");
        r(-3, -16, 6, 3, "#96b3bf");
        for (let i = -10; i < 11; i += 2) r(i, -20, 1, 2, pine);
        r(-3, -10, 6, 8, pine);
        r(-2, -10, 2, 7, slate);
      }
      r(11, -5, 2, 1, mint);
    } else {
      panel(-7, -24, 12, 31, slate, "#8ba5af", pine);
      r(-3, -22, 5, 26, "#2b576e");
      r(1, -21, 2, 23, "#64aabb");
      for (let j = 0; j < 5; j++) r(-6, -20 + j * 3, 2, 1, pine);
    }
    ctx.restore();
  }
  if (key === "tanaman") leaves(0, 0, 1.45);
  else if (key.startsWith("kursi")) {
    const dir = key.at(-1);
    for (const i of [-1, 1]) {
      for (let j = 0; j < 8; j++) r(i * j * 2 - 1, 9 + j, 4, 3, pine);
      box(i * 14 - 3, 15, 7, 5, slate);
    }
    r(-2, 4, 5, 11, ink);
    r(-1, 5, 2, 9, sky);
    box(-3, 16, 7, 6, slate);
    panel(-14, -6, 28, 17, "#387480", sky, pine);
    panel(-12, -7, 24, 15, "#5a9da4", "#9dcec2", teal);
    for (const x of [-16, 11]) {
      r(x + 1, -6, 3, 10, pine);
      box(x, -10, 5, 9, slate);
      r(x + 1, -9, 2, 6, sky);
    }
    const side = dir === "E" || dir === "W";
    const x = side ? (dir === "E" ? 9 : -16) : -14,
      y = dir === "S" ? -12 : -28;
    const bw = side ? 8 : 28;
    panel(x, y, bw, 24, "#285665", sky, pine);
    panel(x + 1, y + 1, bw - 2, 17, "#448599", "#8bc8c4", "#336175", teal);
    for (let j = 4; j < 16; j += 3) r(x + 3, y + j, bw - 6, 1, "#649fa6");
    box(x + 2, y + 16, bw - 4, 6, "#38627a", pine);
    if (dir === "S") {
      r(-3, y + 7, 6, 16, pine);
      r(-2, y + 8, 2, 14, slate);
    }
  } else if (key === "sofa") {
    for (const x of [-58, 49]) panel(x, 8, 10, 13, dark, honey, ink);
    panel(-66, -33, 132, 48, teal, mint, pine);
    panel(-63, -37, 126, 36, jade, mint, teal);
    for (let i = -1; i <= 1; i++) {
      const x = i * 36 - 18;
      panel(x, -35, 37, 27, "#539e8d", "#a3d8ab", teal, teal);
      r(x + 4, -31, 28, 1, mint);
      r(x + 5, -14, 26, 2, "#468875");
      for (const j of [10, 25]) {
        r(x + j, -24, 3, 3, teal);
        r(x + j, -21, 3, 1, mint);
      }
      panel(x, -10, 37, 17, "#78b69d", "#b0e3ad", "#4c907e", teal);
      r(x + 2, 2, 32, 1, mint);
    }
    r(-52, 10, 104, 2, "#438076");
    for (const x of [-67, 52]) panel(x, -20, 15, 34, "#579e91", mint, teal);
    for (const x of [-51, 31]) {
      panel(x, -25, 20, 19, red, light, wood, dark);
      diamond(x + 10, -16, 7, gold);
      diamond(x + 10, -16, 4, cream);
      diamond(x + 10, -16, 2, red);
    }
  } else if (["rak_meja_kecil", "lemari", "rak_dokumen", "server"].includes(key)) {
    const rack = key === "server",
      width = key === "rak_meja_kecil" ? 48 : key === "lemari" ? 64 : 76,
      x = -width / 2;
    const y = key === "rak_meja_kecil" ? -51 : -77;
    panel(x, y, width, 13 - y, rack ? slate : wood, rack ? sky : light, rack ? pine : dark);
    panel(
      x - 1,
      y - 3,
      width + 2,
      16,
      rack ? "#788a99" : honey,
      rack ? "#b9c8d0" : cream,
      rack ? slate : wood,
    );
    if (key === "lemari") {
      for (let i = 0; i < 2; i++) {
        const a = x + 3 + 29 * i;
        panel(a, y + 15, 29, 71, "#e9b778", cream, honey, dark);
        r(a + 4, y + 21, 21, 31, honey);
        r(a + 5, y + 22, 19, 29, "#efc789");
        panel(a + 7, y + 24, 15, 6, cream, paper, light, wood);
        box(a + (i ? 3 : 22), -20, 4, 11, gold, dark);
      }
    } else if (rack) {
      for (const a of [-35, 1]) {
        panel(a, y + 14, 34, 72, pine, slate, ink);
        for (let i = 0; i < 5; i++) {
          const b = y + 17 + i * 13;
          panel(a + 2, b, 30, 12, slate, "#778899", pine);
          r(a + 4, b + 3, 14, 5, pine);
          r(a + 5, b + 4, 9, 1, "#7792ae");
          r(a + 21, b + 4, 3, 2, mint);
          r(a + 26, b + 4, 2, 2, i % 2 ? gold : sky);
        }
      }
    } else {
      for (let i = 0; i < (width === 48 ? 2 : 3); i++) {
        const b = y + 15 + i * 24;
        panel(x + 3, b, width - 6, 23, "#82503f", dark, honey, dark);
        for (let j = 0; j < Math.floor((width - 10) / 7); j++) {
          const a = x + 5 + j * 7,
            top = b + 2 + ((j * 5 + i * 2) % 4);
          const cover = [teal, sky, red, gold, cream, "#76916b"][Math.floor(j / 2 + i) % 6];
          r(a, top, 6, b + 20 - top, cover);
          r(a, top, 1, b + 20 - top, "#ffedc851");
          r(a + 1, top + 2, 4, 4, paper);
          r(a + 2, b + 16, 2, 2, dark);
        }
      }
    }
  } else if (key === "kamar_mandi") {
    panel(-21, -37, 42, 60, "#acc8c9", paper, "#809aa3", slate);
    panel(-22, -44, 44, 23, "#edf4dd", paper, "#b1c5c0", slate);
    r(-5, -38, 10, 4, sky);
    panel(-19, -18, 38, 38, "#e5eee6", paper, "#c5d8cd", slate);
    panel(-14, -14, 28, 27, "#a5dfe1", "#75b6cd", paper, teal);
    r(-8, -7, 12, 3, "#e0f4dc");
  } else if (key.startsWith("tangga")) {
    const down = key === "tangga-2";
    ctx.translate(-w / 2, -h);
    r(0, 42, w, 278, ink);
    for (let i = 0; i < 12; i++) {
      const y = 50 + i * 22;
      r(7, y, 80, 21, down ? "#64454a" : wood);
      r(7, y, 80, 15, down ? ["#81584f", "#975f4d", wood, honey][Math.floor(i / 3)] : honey);
      r(7, y + 13, 80, 3, down ? ["#9b6756", wood, honey, light][Math.floor(i / 3)] : light);
      r(12, y + 12, 70, 1, wood);
    }
    if (down) {
      for (let i = 0; i < 10; i++) {
        r(94 + i * 22, 49, 20, 77, wood);
        r(94 + i * 22, 49, 4, 77, light);
        if (i < 6) {
          r(233, 127 + i * 23, 80, 21, "#81584f");
          r(233, 127 + i * 23, 80, 3, honey);
        }
      }
      for (let x = 95; x < 320; x += 18) panel(x, 260, 6, 60, honey, light, wood);
      panel(88, 259, 232, 12, honey, cream, wood);
      panel(88, 308, 232, 8, wood, honey, dark);
    }
    for (const x of [0, 85]) {
      panel(x, 42, 11, 277, wood, light, dark);
      for (let y = 43; y < 319; y += 52) panel(x, y, 11, 13, honey, cream, wood);
    }
  } else {
    const cubicle = key.startsWith("kubikel"),
      k = Number(key.at(-1)),
      dir = cubicle ? (k < 2 ? "E" : "W") : key.at(-1);
    const boxes = colliders[key];
    for (const [dx, dy, bw, bh] of boxes) {
      const x = Math.round(dx - bw / 2),
        y = Math.round(dy - bh / 2) - 13;
      for (const a of [x + 2, x + bw - 9]) panel(a, y + bh - 5, 7, 17, dark, honey, ink);
      panel(x, y + 6, bw, bh + 1, wood, honey, dark);
      panel(x, y, bw, bh, honey, cream, wood);
      r(x + 2, y + 2, bw - 4, bh - 4, "#efb978");
      for (let j = 6; j < bh - 3; j += 9) {
        r(x + 3, y + j, bw - 6, 1, "#cf915a");
        r(x + 3, y + j + 1, bw - 6, 1, "#f6cd8a");
        r(x + 5 + ((j * 3) % (bw - 22)), y + j - 2, 13, 1, "#ffda9555");
      }
    }
    if (cubicle) {
      const left = k < 2,
        top = k === 0 || k === 3;
      panel(-58, top ? -38 - 37 : 30, 116, 14, teal, mint, pine);
      panel(-57, top ? -74 : 31, 114, 8, jade, mint, teal, teal);
      panel(left ? -59 : 50, -75, 9, 121, jade, mint, teal, pine);
      ctx.translate(left ? -33 : 33, 0);
    }
    if (key.startsWith("meja-kopi")) {
      if (key.endsWith("-r1")) ctx.rotate(Math.PI / 2);
      book(-23, -18, teal);
      book(-19, -21, red);
      mug(13, -12);
      mug(4, -21);
    } else if (key.includes("kosong")) {
      book(-6, -19, teal);
      r(-3, -17, 12, 13, dark);
      r(-3, -18, 12, 13, paper);
      r(-1, -15, 7, 1, sky);
      r(-1, -12, 5, 1, sky);
      r(6, -14, 2, 9, red);
      if (cubicle) leaves(0, k === 0 || k === 3 ? -34 : 30, 0.65);
      else if (dir === "N" || dir === "S") mug(20, -18);
      else mug(-9, 7);
    } else {
      const side = dir === "E" || dir === "W";
      if (side) {
        const sign = dir === "E" ? 1 : -1;
        monitor(-sign * 5, -10, dir);
        ctx.save();
        ctx.translate(sign * 10, -12);
        ctx.rotate((sign * Math.PI) / 2);
        keyboard(-13, -4);
        ctx.restore();
        if (!key.includes("kecil")) mug(-sign * 9, 13);
        if (cubicle) leaves(0, k === 0 || k === 3 ? -37 : 31, 0.68);
        if (key.includes("lebar")) {
          book(-6, 22, red);
          leaves(-4, -45, 0.83);
        }
      } else {
        const small = key.includes("kecil");
        if (!small) mug(21, -14);
        if (dir === "N") keyboard(-13, small ? -30 : -34);
        monitor(0, dir === "N" ? -3 : -14, dir);
        if (dir === "S") keyboard(-14, -7);
      }
    }
  }
  return c;
}
