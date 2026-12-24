import { drawObject } from "../../art-source/office.js";
import { brush, ink, dark, wood, honey, light, mint } from "../../art-source/pixels.js";
import { specs, pivot } from "../systems/art.js";
import { rotatedKey, turns, catalog } from "./orientation.js";

// Draw upright side and rear elevations. Rotating a flat PNG would lay tall objects on their sides.
function elevation(key, turn, name, boxes) {
  const { ctx, c, panel, r } = brush(name);
  ctx.translate(...pivot(name));
  if (turn === 3) ctx.scale(-1, 1);
  const side = turn % 2;
  const [, , bw, bh] = boxes[key][0];
  if (key === "sofa") {
    const teal = "#34635e",
      green = "#539583",
      darkGreen = "#213d46";
    if (side) {
      panel(-23, -76, 46, 147, teal, mint, darkGreen);
      for (let i = -61; i < 60; i += 40) {
        panel(-21, i - 8, 33, 40, "#86bba0", mint, teal);
        panel(2, i - 12, 18, 41, green, mint, teal);
        r(9, i + 5, 4, 4, teal);
      }
      for (const y of [-81, 42]) panel(-17, y, 21, 20, "#e07954", light, dark);
      for (const y of [-84, 43]) panel(-23, y, 46, 17, green, mint, teal);
    } else {
      panel(-66, -33, 132, 48, teal, mint, darkGreen);
      panel(-63, -37, 126, 15, green, mint, teal);
      for (let x = -60; x < 60; x += 40) panel(x, -24, 40, 37, green, mint, teal);
    }
  } else {
    const server = key === "server";
    const width = server ? (side ? 50 : 76) : side ? bh : bw,
      depth = server ? (side ? 76 : 50) : side ? bw : bh;
    const bottom = Math.floor(depth / 2),
      h = key === "rak_meja_kecil" ? 58 : 80;
    const x = -Math.floor(width / 2),
      y = bottom - h,
      face = server ? "#445572" : wood,
      trim = server ? "#82a4b8" : light;
    panel(x, y, width, h, face, trim, dark);
    panel(x - 1, y - depth + 10, width + 2, depth - 6, server ? "#7a8ba3" : honey, trim, dark);
    panel(x + 4, y + 7, width - 8, h - 13, server ? "#334359" : "#c48658", face, dark);
    if (side) r(x + 1, y + 4, 3, h - 5, server ? "#17263c" : dark);
    else r(0, y + 5, 2, h - 7, dark);
    if (server) for (let j = 0; j < 9; j++) r(x + 9, y + 16 + j * 5, width - 18, 2, ink);
    else for (let i = 0; i < 3; i++) r(x + 7 + i * 5, y + 12 + i * 9, 1, 16, "#eed39a77");
  }
  return c;
}

export function addDirections(pack, colliders, basePlans) {
  const keys = new Set([...Object.keys(catalog), ...basePlans.flatMap((m) => m.furniture.map((f) => f.key))]);
  for (const key of keys)
    for (let turn = 1; turn < turns(key); turn++) {
      const name = rotatedKey(key, turn);
      if (pack.art[name]) continue;
      if (name.endsWith("_x")) specs[name] = [128, 160];
      if (name.includes("-r")) {
        specs[name] = [160, 224];
        pack.art[name] =
          key === "meja-kopi" ? drawObject(name, colliders) : elevation(key, turn, name, colliders);
      } else pack.art[name] = drawObject(name, colliders);
    }
}
