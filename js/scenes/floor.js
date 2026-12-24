import { daylight, trim, stairTrim } from "./trim.js";
import { canvas, paint, pivot } from "../systems/art.js";

const surface = {
  IPDS: "karpet-biru",
  Pengolahan: "karpet-hijau",
  PST: "ubin",
  "Tata Usaha": "karpet-merah",
  Teknis: "karpet-ungu",
};

// Bake the static scenery once on entry. Patterns are anchored to the segment's top left.
export function background(map, art, supplied) {
  const c = canvas(map.width, map.height),
    ctx = c.getContext("2d"),
    r = paint(ctx);
  const pattern = (key, x, y, w, h) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = ctx.createPattern(art[key], "repeat");
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };
  let seed = 31;
  function random(n) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  }
  const grass = map.floor === 1;
  if (grass) {
    pattern("rumput", 0, 0, map.width, map.height);
    if (!supplied.has("rumput"))
      for (let i = 0; i < 3000; i++) {
        const x = random(map.width),
          y = random(map.height);
        r(x, y, 6, 2, "#42694538");
        r(x + 5, y - 3, 3, 4, "#ecffd74a");
        if (i % 17 === 0) {
          r(x, y, 6, 5, i % 2 ? "#ffeda1" : "#fff6e6");
          r(x + 2, y + 2, 2, 2, "#ee9b58");
        }
      }
    pattern("jalan-masuk", 996, 1472, 240, 494);
    for (let x = 190; x < 1780; x += 52) if (x < 940 || x > 1225) ctx.drawImage(art.semak, x - 4, 1489);
    for (let y = 175; y < 1430; y += 44) for (const x of [110, 1812]) ctx.drawImage(art.semak, x - 4, y - 21);
  } else r(0, 0, c.width, c.height, "#a9c2cb");
  const [a, b, u, v] = map.building;
  r(a - 10, b - 10, u - a + 24, v - b + 42, "#34504e55");
  pattern("parket", a, b, u - a, v - b);
  if (!supplied.has("parket"))
    for (let y = b; y < v; y += 16) {
      for (let x = a + random(90); x < u; x += 96) r(x, y, 2, 16, "#ae764d44");
    }
  for (const room of map.rooms) {
    ctx.save();
    ctx.beginPath();
    for (const [x, y] of room.poly) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.clip();
    pattern(surface[room.name] || "ubin", a, b, u - a, v - b);
    ctx.restore();
  }
  pattern("ubin", a, b, 704, 256);
  if (grass) ctx.drawImage(art.permadani, 1267, 1110);
  daylight(r, map);
  for (const [x, y, w, h] of map.doors) {
    if (x === w) pattern("pintu-tegak", x - 10, y, 20, h - y);
    else pattern("pintu-datar", x, y - 10, w - x, 20);
  }
  for (const [x, y, w, h] of map.walls) {
    if (y === h) {
      const key = y === b ? "dinding-utara" : y === v ? "dinding-selatan" : "dinding-dalam";
      const height = art[key].height;
      r(x - 8, y + 4, w - x + 16, 14, "#4a3c4430");
      r(x - 5, y + 16, w - x + 10, 8, "#4a3c4414");
      pattern(key, x - 8, y - height + 6, w - x + 16, height);
    } else {
      r(x + 6, y, 14, h - y + 6, "#4b353626");
      pattern("dinding-tegak", x - 9, y - 8, 18, h - y + 14);
    }
  }
  for (const [x, y, w, h] of map.windows) {
    if (y === h && y === b) pattern("jendela-utara", x, y - 62, w - x, 52);
    else if (x === w) pattern("jendela-tegak", x - 7, y, 14, h - y);
    else pattern("jendela-datar", x, y - 19, w - x, 14);
  }
  trim(r, map);
  const id = "tangga-" + map.floor,
    [px, py] = pivot(id);
  ctx.drawImage(art[id], map.stairBox[0] + (map.stairBox[2] - map.stairBox[0]) / 2 - px, map.stair.y - py);
  stairTrim(r, map);
  for (const f of map.furniture) {
    if (f.key.startsWith("kursi_") || f.key === "tanaman") {
      const width = f.key === "tanaman" ? 16 : 21;
      for (let i = -5; i <= 5; i++) {
        const dx = width - Math.floor((i * i) / 3);
        r(f.x - dx + 2, f.y + (f.key === "tanaman" ? 7 : 16) + i * 2, dx * 2, 2, "#44364129");
      }
      continue;
    }
    for (const [x, y, w, h] of f.boxes) {
      r(x + 3, y + 8, w - x + 5, h - y + 4, "#40294513");
      r(x, y + 4, w - x + 4, h - y + 3, "#49324225");
      r(x + 3, h - 1, w - x - 6, 5, "#51364924");
    }
  }
  return c;
}
