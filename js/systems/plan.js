import { orientDesk, rotatedKey } from "../admin/orientation.js";
export const tools = {
  pc: "PC",
  monitor: "Monitor",
  webcam: "Webcam",
  printer: "Printer",
  scanner: "Scanner",
  dokumen: "Dokumen",
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const centerBox = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
const halls = {
  1: [
    ["sofa", 1410, 1176],
    ["meja-kopi", 1410, 1260],
    ["tanaman", 1290, 1172],
    ["tanaman", 1536, 1172],
    ["tanaman", 1250, 1400],
    ["tanaman", 959, 1400],
    ["tanaman", 1350, 286],
    ["tanaman", 1724, 286],
    ["tanaman", 259, 618],
    ["tanaman", 257, 1394],
    ["tanaman", 1706, 910],
    ["sofa", 1506, 450],
    ["meja-kopi", 1506, 534],
  ],
  2: [
    ["tanaman", 281, 643],
    ["tanaman", 1184, 851],
    ["tanaman", 842, 1403],
    ["tanaman", 1280, 264],
    ["tanaman", 984, 1393],
    ["tanaman", 1638, 1411],
  ],
};

export function inside(x, y, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i],
      [c, d] = poly[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
}

// Both manual steering and automatic routes test the same clearance around the feet.
export function createPlan(map, floor, colliders, layout = null) {
  const objects = (name) => map.layers.find((l) => l.name === name)?.objects || [];
  const points = (o) => (o.polygon || o.polyline).map((p) => [p.x + o.x, p.y + o.y]);
  function segments(name) {
    return objects(name).flatMap((o) => {
      const p = points(o);
      return p
        .slice(1)
        .map(([x, y], i) => [
          Math.min(x, p[i][0]),
          Math.min(y, p[i][1]),
          Math.max(x, p[i][0]),
          Math.max(y, p[i][1]),
        ]);
    });
  }
  const originalDoors = segments("pintu");
  function shift(segments, changes) {
    return segments.map(([x, y, u, v], i) => {
      const offset = changes?.[i] ?? 0;
      return x === u ? [x, y + offset, u, v + offset] : [x + offset, y, u + offset, v];
    });
  }
  const doors = shift(originalDoors, layout?.doors);
  const windows = shift(segments("jendela"), layout?.windows);
  // The old floor plan includes uncut perimeter walls at the two exits.
  let walls = segments("dinding");
  // Interior walls already have gaps in Tiled. Fill a moved opening before cutting its new span.
  if (layout)
    originalDoors.forEach((door, i) => {
      if (layout.doors[i]) walls.push(door);
    });
  for (const [a, b, c, d] of doors) {
    walls = walls.flatMap(([x, y, u, v]) => {
      if (b === d && y === v && b === y && a < u && c > x)
        return [
          [x, y, a, y],
          [c, y, u, y],
        ].filter((w) => w[0] < w[2]);
      if (a === c && x === u && a === x && b < v && d > y)
        return [
          [x, y, x, b],
          [x, d, x, v],
        ].filter((w) => w[1] < w[3]);
      return [[x, y, u, v]];
    });
  }
  const rooms = objects("ruang").map((o) => ({ name: o.name, poly: points(o) }));
  const dots = Object.fromEntries(objects("titik").map((o) => [o.name, { x: o.x, y: o.y }]));
  const stair = dots.tangga;
  const stairBox = floor === 1 ? [stair.x - 41, 194, stair.x + 41, stair.y] : [896, 192, 1216, stair.y];
  const solids = [...walls, stairBox];
  const furniture = [];
  function add(key, x, y, desk = null) {
    // A reservable chair needs an accessible anchor. Standalone seats are solid.
    const shape = !desk && key.startsWith("kursi_") ? [[0, 0, 24, 24]] : colliders[key];
    const boxes = (shape || []).map(([dx, dy, w, h]) => centerBox(x + dx, y + dy, w, h));
    furniture.push({ key, x, y, boxes, desk });
    solids.push(...boxes);
  }
  const desks = objects("meja").map((o, i) => {
    const p = Object.fromEntries(o.properties.map((v) => [v.name, v.value]));
    const { x, y, turn = 0 } = layout?.desks[i] ?? o;
    const { image, dx, dy } = orientDesk(p.gambar, p.kursi_dx, p.kursi_dy, turn);
    const seat = { x: x + dx, y: y + dy };
    const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "E" : "W") : dy > 0 ? "S" : "N";
    const desk = {
      id: o.name,
      x,
      y,
      seat,
      side,
      floor,
      room: rooms.find((r) => inside(x, y, r.poly))?.name || "Lobi",
      tools: layout?.desks[i].tools ?? [],
      key: image,
    };
    add(image, x, y, desk);
    add("kursi_" + side, seat.x, seat.y, desk);
    return desk;
  });
  if (layout) {
    for (const item of layout.furniture) add(rotatedKey(item.key, item.turn), item.x, item.y);
  } else {
    for (const o of objects("furnitur")) add(o.name, o.x, o.y);
    for (const item of halls[floor]) add(...item);
  }
  const [left, top, right, bottom] = [192, 192, 1792, 1472];
  const labels =
    floor === 1
      ? [
          ["IPDS", 742, 778],
          ["Pengolahan", 742, 1260],
          ["PST", 1696, 1255],
        ]
      : [
          ["Tata Usaha", 545, 622],
          ["Teknis", 1490, 835],
          ["Laktasi", 1120, 964],
          ["Gudang", 960, 964],
          ["Kamar mandi", 800, 230],
          ["Musala", 350, 230],
        ];
  const plan = {
    floor,
    desks,
    walls,
    doors,
    windows,
    rooms,
    furniture,
    stair,
    stairBox,
    labels,
    width: map.width * 32,
    height: map.height * 32,
    arrival: dots.datang,
    entrance: dots.spawn,
    start: floor === 1 ? { x: 1088, y: 1200 } : dots.datang,
    building: [left, top, right, bottom],
  };
  plan.clear = (x, y) => {
    if (x < left + 10 || x > right - 10 || y < top + 10 || y > bottom - 10) {
      if (floor !== 1 || x < 1078 || x > 1156 || y < bottom - 10 || y > dots.spawn.y) return false;
    }
    for (const [a, b, c, d] of solids) if (x > a - 10 && x < c + 10 && y > b - 10 && y < d + 10) return false;
    return true;
  };
  return plan;
}

export function deskAt(plan, x, y) {
  let best = null,
    near = Infinity;
  for (const o of plan.furniture) {
    if (!o.desk) continue;
    const r = distance({ x, y }, o);
    if (r < near && (r < 26 || o.boxes.some(([a, b, c, d]) => x >= a && x <= c && y >= b - 20 && y <= d))) {
      best = o.desk;
      near = r;
    }
  }
  return best;
}

export function lineClear(map, start, end) {
  const steps = Math.ceil(distance(start, end) / 5);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!map.clear(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t)) return false;
  }
  return true;
}

// Breadth-first search on a 12px grid. Shortcuts are accepted only with full clearance.
export function route(map, start, goal, tolerance = 16) {
  if (map.clear(goal.x, goal.y) && lineClear(map, start, goal)) return [goal];
  const size = 12,
    cols = Math.ceil(map.width / size),
    rows = Math.ceil(map.height / size);
  const count = cols * rows;
  const cells = (map.cells ??= new Int8Array(count));
  const prev = new Int32Array(count).fill(-1),
    queue = new Int32Array(count);
  const point = (k) => ({ x: (k % cols) * size, y: Math.floor(k / cols) * size });
  let tail = 0,
    head = 0;
  function offer(k, parent) {
    if (prev[k] !== -1 || cells[k] < 0) return;
    const p = point(k);
    if (!cells[k]) cells[k] = map.clear(p.x, p.y) ? 1 : -1;
    if (cells[k] < 0 || (parent < 0 && !lineClear(map, start, p))) return;
    prev[k] = parent;
    queue[tail++] = k;
  }
  const i = Math.floor(start.x / size),
    j = Math.floor(start.y / size);
  for (const k of [i + j * cols, i + 1 + j * cols, i + (j + 1) * cols, i + 1 + (j + 1) * cols]) offer(k, -2);
  let finish = -1,
    closest = tolerance + 0.01;
  while (head < tail) {
    const k = queue[head++],
      p = point(k);
    const d = distance(p, goal);
    if (d < closest) {
      finish = k;
      closest = d;
    }
    if (d <= 9) break;
    for (const n of [k - 1, k + 1, k - cols, k + cols]) offer(n, k);
  }
  if (finish < 0) return null;
  const path = [];
  for (let k = finish; k >= 0; k = prev[k]) path.push(point(k));
  if (map.clear(goal.x, goal.y) && lineClear(map, path[0], goal)) path.unshift(goal);
  const waypoints = [];
  let anchor = start;
  for (let n = path.length - 1; n >= 0; n--) {
    while (n > 0 && lineClear(map, anchor, path[n - 1])) n--;
    waypoints.push(path[n]);
    anchor = path[n];
  }
  return waypoints;
}
