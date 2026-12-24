import { hex, avatarModel } from "./model.js";
import { block, limb } from "../systems/legs.js";
function mix(n, t, amount) {
  let out = 0;
  for (let bit = 0; bit <= 16; bit += 8) {
    const a = (n >> bit) & 255,
      b = (t >> bit) & 255;
    out |= Math.round(a + (b - a) * amount) << bit;
  }
  return hex(out);
}
const palette = (n) => [
  mix(n, 0x211932, 0.74),
  mix(n, 0x241c39, 0.38),
  hex(n),
  mix(n, 0xfff1bd, 0.42),
  mix(n, 0xffffff, 0.78),
];
export function prepare(c) {
  const kind = avatarModel(c);
  const hair = palette(kind === "hijab" ? c.wrapColor : c.hair);
  const skin = [mix(c.skin, 0x651f31, 0.63), mix(c.skin, 0x9b3d35, 0.29), hex(c.skin)];
  const colors = {
    n: hair[0],
    m: hair[2],
    h: hair[3],
    l: hair[4],
    b: skin[0],
    d: mix(c.skin, 0x872633, 0.45),
    s: skin[1],
    f: skin[2],
    a: mix(c.skin, 0xffefab, 0.4),
    r: mix(c.skin, 0xe45752, 0.43),
  };
  for (const k in colors) colors[k] = colors[k].slice(1);
  return {
    c,
    kind,
    colors,
    skin,
    hair,
    hat: palette(c.hatColor),
    top: palette(c.topColor),
    leg: palette(c.bottomColor),
    shoe: palette(c.shoeColor),
  };
}
export function headDetails(ctx, row, look, blink) {
  const { c, skin, hair, hat } = look,
    side = row === 1 || row === 2,
    back = row === 3;
  const r = (...args) => block(ctx, ...args),
    ink = "#251f32",
    gold = "#ffc762";
  const veil = c.style === 3;
  if (veil && c.wrap) {
    for (let i = 0; i < 10; i++) {
      const half = 9 - Math.floor(i * 0.72),
        x = side ? 13 : 16;
      r(x - half, 29 + i, 2 * half, 1, hair[0]);
      r(x - half + 1, 29 + i, 2 * half - 2, 1, hair[2]);
      if (i > 2) r(x - half + 3, 29 + i, Math.min(3, half - 1), 1, hair[1]);
      r(x - half + 2, 29 + i, 1, 1, hair[3]);
      r(x + half - 3, 29 + i, 1, 1, hair[1]);
    }
    if (!side && !back) r(20, 31, 2, 2, gold);
  }
  if (!veil && c.cut === 1) {
    for (let j = 0; j < 4; j++) {
      const x = 7 + j * 4;
      r(x, 11 - (j % 2), 5, 2, hair[3]);
      r(x + 2, 13, 3, 2, hair[2]);
      r(x, 14, 2, 2, hair[0]);
    }
    if (!back) {
      r(10, 14, 2, 3, hair[1]);
      r(14, 13, 2, 3, hair[2]);
    }
  }
  if (!veil && c.cut === 2) {
    if (!side && !back) {
      r(8, 13, 16, 3, hair[2]);
      r(9, 16, 6, 1, hair[0]);
      r(16, 16, 7, 1, hair[0]);
      r(19, 14, 1, 2, hair[3]);
    }
    if (side || back) {
      ctx.clearRect(0, 29, 32, 8);
      r(side ? 5 : 7, 28, side ? 10 : 18, 1, hair[0]);
    } else {
      ctx.clearRect(0, 29, 32, 8);
      r(6, 28, 4, 1, hair[0]);
      r(22, 28, 4, 1, hair[0]);
    }
  }
  if (!back) {
    if (c.face === 1) {
      if (side) {
        r(25, 23, 2, 3, skin[0]);
        r(24, 23, 2, 2, skin[2]);
      } else
        for (const x of [7, 22]) {
          r(x, 22, 3, 4, skin[0]);
          r(x + (x === 7 ? 1 : 0), 22, 2, 3, skin[1]);
          r(x + (x === 7 ? 1 : 0), 23, 2, 1, "#ea8570");
        }
    } else if (c.face === 2) {
      for (let j = 0; j < 4; j++) {
        const l = side ? 11 + j : 8 + j,
          rr = side ? 25 - j : 23 - j;
        if (!side) {
          if (veil || c.cut > 0) r(8, 24 + j, j + 1, 1, hair[1]);
          else ctx.clearRect(7, 24 + j, j + 1, 1);
          r(l, 24 + j, 1, 1, skin[0]);
        }
        if (!side && (veil || c.cut > 0)) r(rr, 24 + j, j + 1, 1, hair[1]);
        else ctx.clearRect(rr + 1, 24 + j, 4, 1);
        r(rr, 24 + j, 1, 1, skin[0]);
      }
    }
    const mouth = side ? 21 : 14;
    if (c.mood) {
      r(mouth, 24, side ? 3 : 5, 2, skin[2]);
      r(mouth + 1, 25, side ? 2 : 3, 1, skin[0]);
    }
    if (c.mood === 2) {
      r(mouth, 24, side ? 3 : 5, 2, skin[0]);
      r(mouth + 1, 24, side ? 2 : 3, 1, "#fff5d3");
      r(mouth + 1, 25, 2, 1, "#db6866");
      if (!blink)
        for (const x of side ? [20] : [9, 19]) {
          r(x, 19, 4, 4, skin[2]);
          r(x, 20, 4, 1, ink);
          r(x, 21, 1, 1, ink);
          r(x + 3, 21, 1, 1, ink);
        }
    }
    if (c.glasses) {
      for (const x of side ? [19] : [8, 18]) {
        r(x, 18, 7, 1, ink);
        r(x, 19, 1, 4, ink);
        r(x + 6, 19, 1, 4, ink);
        r(x + 1, 23, 5, 1, ink);
        r(x + 1, 19, 1, 1, "#c4ede6");
      }
      r(side ? 14 : 15, 20, side ? 5 : 3, 1, ink);
    }
  }
  if (c.cap && !veil) {
    for (let i = 0; i < 8; i++) {
      const d = [6, 4, 2, 1, 0, 0, 0, 0][i];
      r(5 + d, 4 + i, 22 - 2 * d, 1, hat[0]);
      if (i) r(6 + d, 4 + i, 20 - 2 * d, 1, hat[2]);
    }
    r(9, 6, 4, 1, hat[3]);
    r(7, 8, 2, 2, hat[3]);
    r(5, 11, 22, 2, hat[1]);
    if (!back) {
      r(side ? 17 : 5, 12, side ? 12 : 22, 3, hat[0]);
      r(side ? 18 : 6, 12, side ? 10 : 20, 2, hat[3]);
      r(side ? 22 : 14, 8, 4, 3, gold);
    } else r(13, 11, 6, 2, hat[4]);
  }
}

export function shirt(ctx, look, row, x, y, belt, swing) {
  const { top: t, c } = look,
    side = row === 1 || row === 2,
    back = row === 3;
  const width = side ? 12 : 16,
    a = x - width / 2,
    h = belt - y;
  const r = (...args) => block(ctx, ...args);
  const ink = "#251f32",
    white = "#fff9dc",
    gold = "#ffbe55";
  r(x - 3, y - 2, 6, 4, look.skin[0]);
  r(x - 2, y - 1, 4, 4, look.skin[1]);
  r(a + 1, y, width - 2, h + 1, t[0]);
  r(a, y + 2, width, h - 2, t[0]);
  r(a + 1, y + 2, width - 2, h - 3, t[2]);
  r(a + 2, y + 1, width - 4, 1, t[4]);
  r(a + 1, y + 3, 1, h - 5, t[3]);
  r(a + width - 3, y + 3, 2, h - 5, t[1]);
  r(a + 1, belt - 1, width - 2, 1, t[1]);
  if (c.outfit === 5) {
    for (let j = y + 3; j < belt - 1; j += 4)
      for (let i = a + 2 + ((j - y - 3) % 8 ? 2 : 0); i < a + width - 2; i += 5) {
        r(i - 1, j, 3, 1, t[0]);
        r(i, j - 1, 1, 3, gold);
        r(i, j, 1, 1, white);
        r(i + 1, j + 2, 1, 1, t[3]);
      }
  } else if (c.outfit === 2) {
    r(a + 1, y + 3, width - 2, 3, "#31475d");
    r(a + 1, y + 4, width - 2, 1, white);
    r(a + 1, belt - 3, width - 2, 1, t[3]);
  } else if (c.outfit === 7) {
    r(a + 1, y, width - 2, 4, t[1]);
    r(a + 2, y + 1, width - 4, 2, t[3]);
    r(a + 2, belt - 3, width - 4, 2, t[1]);
    if (!back && !side) {
      r(x - 3, y + 3, 1, 4, white);
      r(x + 2, y + 3, 1, 4, white);
      r(x - 4, belt - 5, 8, 2, t[3]);
    }
  } else if (c.outfit === 6) {
    r(x - 3, y + 1, 6, 2, t[1]);
    r(x - 2, y + 1, 4, 1, look.skin[1]);
  } else {
    if (!side && !back) {
      r(x, y + 2, 1, h - 3, t[1]);
      for (let k = y + 4; k < belt - 1; k += 3) r(x, k, 1, 1, t[4]);
      for (const d of [-1, 1]) {
        r(x + 3 * d - 1, y + 1, 3, 2, t[1]);
        r(x + 2 * d - 1, y + 1, 3, 1, t[4]);
        r(x + 2 * d, y + 2, 1, 1, t[4]);
        if (c.outfit === 1) {
          r(x + d * 5 - 1, y + 4, 3, 4, t[1]);
          r(x + d * 5 - 1, y + 5, 3, 2, t[3]);
          r(x + d * 5, y + 5, 1, 1, gold);
          r(x + d * 5 - 1, y + 1, 3, 1, ink);
        }
      }
      if (c.outfit === 8 || c.outfit === 1) {
        r(x - 6, y + 4, 4, 1, ink);
        r(x + 4, y + 3, 2, 1, gold);
      }
    } else if (back) {
      r(a + 2, y + 4, width - 4, 1, t[1]);
      r(x, y + 4, 1, 4, t[3]);
    }
  }
  if (c.outfit !== 7) {
    r(a + 1, belt, width - 2, 1, ink);
    if (!side && !back) r(x - 1, belt, 2, 1, gold);
  }
  if (c.style !== 3) badge(ctx, look, row, x, y, swing);
}
// A badge sits on the outermost fabric, including a long headscarf.
export function badge(ctx, look, row, x, y, swing) {
  if (row === 3) return;
  const { c } = look,
    side = row === 1 || row === 2,
    dir = row === 1 ? -1 : 1;
  const white = "#fff9dc",
    gold = "#ffbe55";
  const r = (...args) => block(ctx, ...args);
  const cord = c.style === 3 ? "#53b3aa" : "#117671",
    badge = "#143e50";
  if (side) {
    if (c.lanyard) r(x + dir * 4, y + 2, 1, 7, cord);
    if (c.card) r(x + dir * 5, y + (c.lanyard ? 7 : 4), 2, 4, badge);
  } else {
    if (c.lanyard)
      for (let i = c.style === 3 ? 1 : 0; i < 7; i++) {
        const d = 3 - Math.floor(i / 2);
        r(x + d, y + i, 1, 1, cord);
        r(x - d, y + i, 1, 1, cord);
      }
    if (c.card) {
      const left = c.lanyard ? x - 3 - Math.round(swing) : x + 2,
        top = y + (c.lanyard ? 7 : 4);
      r(left, top, 6, 5, badge);
      r(left + 1, top + 1, 4, 3, white);
      r(left + 1, top + 1, 2, 2, cord);
      r(left + 4, top + 2, 1, 1, gold);
    }
  }
}
export function sleeve(ctx, look, x, y, ex, ey, wx, wy, far, watch) {
  const { top: t, c, skin } = look,
    len = c.outfit === 7 ? 1 : c.sleeve;
  const short = len !== 1,
    bare = len === 2;
  const cloth = far ? t[1] : t[2];
  limb(
    ctx,
    x,
    y,
    ex,
    ey,
    5,
    bare ? skin[0] : t[0],
    bare ? skin[1] : cloth,
    far ? null : bare ? skin[2] : t[3],
  );
  limb(
    ctx,
    ex,
    ey,
    wx,
    wy,
    4,
    short ? skin[0] : t[0],
    short ? skin[1] : cloth,
    far ? null : short ? skin[2] : t[3],
  );
  if (c.outfit === 1 && !bare) {
    block(ctx, x - 1, y, 3, 2, "#243c54");
    block(ctx, x, y, 1, 1, "#e7bd65");
  }
  if (c.outfit === 5 && !bare) {
    block(ctx, x - 1, y + 1, 2, 1, "#f0c375");
    block(ctx, x, y + 2, 1, 1, t[4]);
  }
  block(ctx, wx - 2, wy - 1, 4, 3, skin[0]);
  block(ctx, wx - 1, wy - 1, 2, 2, skin[2]);
  if (c.watch && watch) {
    const ax = Math.round(0.7 * wx + 0.3 * ex),
      ay = Math.round(0.7 * wy + 0.3 * ey);
    block(ctx, ax - 2, ay - 1, 4, 3, "#212534");
    block(ctx, ax - 1, ay - 1, 2, 2, "#ffcf63");
  }
}
