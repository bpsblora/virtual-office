import { canvas, specs } from "../js/systems/art.js";
export const ink = "#3e3745",
  dark = "#685055",
  wood = "#af6f4d",
  honey = "#da955f",
  light = "#ffce88",
  cream = "#fff1c4",
  mint = "#8ccead";
export function brush(key) {
  const c = canvas(...specs[key]),
    ctx = c.getContext("2d");
  const r = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const box = (x, y, w, h, color, border = ink) => {
    r(x + 1, y, w - 2, h, border);
    r(x, y + 1, w, h - 2, border);
    r(x + 1, y + 1, w - 2, h - 2, color);
  };
  const panel = (x, y, w, h, face, highlight, shade, border = ink) => {
    box(x, y, w, h, face, border);
    r(x + 2, y + 1, w - 4, 1, highlight);
    r(x + 1, y + 2, 1, h - 4, highlight);
    r(x + 2, y + h - 2, w - 4, 1, shade);
    r(x + w - 2, y + 2, 1, h - 4, shade);
  };
  const diamond = (x, y, n, color) => {
    for (let j = -n; j <= n; j++) {
      const a = n - Math.abs(j);
      r(x - a, y + j, 2 * a + 1, 1, color);
    }
  };
  return { c, ctx, r, box, panel, diamond, w: c.width, h: c.height };
}
