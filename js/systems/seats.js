// A chair faces away from its backrest. Rows correspond to front, left, right, back.
import { AVATAR_SCALE } from "./gait.js";
import { route } from "./plan.js";
const backs = ["N", "E", "W", "S"];
const facing = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
];
export function previewSeat(ctx, art, row, x, y, front = false) {
  if (front && row !== 3) return;
  const chair = art["kursi_" + backs[row]],
    h = front ? 20 : 0;
  const scale = 1 / AVATAR_SCALE;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(chair, 0, h, 48, 64 - h, x - 24 * scale, y - (32 - h) * scale, 48 * scale, (64 - h) * scale);
}
export function loungeAt(map, x, y) {
  for (const o of map.furniture) {
    if (o.desk) continue;
    const sofa = o.key === "sofa" || o.key.startsWith("sofa-r");
    if (!sofa && !o.key.startsWith("kursi_")) continue;
    const [a, b, u, v] = o.boxes[0];
    if (x < a - 4 || x > u + 4 || y < b - 16 || y > v + 4) continue;
    const row = sofa ? [0, 1, 3, 2][Number(o.key.at(-1)) || 0] : backs.indexOf(o.key.at(-1));
    const [dx, dy] = facing[row];
    const along = sofa ? Math.max(-1, Math.min(1, Math.round((dy ? x - o.x : y - o.y) / 36))) * 36 : 0;
    return {
      lounge: true,
      row,
      item: o,
      x: o.x + (dy ? along : 0),
      y: o.y + (dx ? along : 0),
      dx,
      dy,
      distance: sofa ? 34 : 24,
    };
  }
  return null;
}
// Keep navigation on the accessible side. Only the rendered sitting pose is over the cushion.
export function approach(map, position, seat) {
  const { x, y, dx, dy, distance } = seat;
  for (const offset of [0, 16, -16, 32, -32]) {
    const goal = { x: x + dx * distance + dy * offset, y: y + dy * distance + dx * offset };
    if (!map.clear(goal.x, goal.y)) continue;
    const path = route(map, position, goal);
    if (path?.at(-1)?.x === goal.x && path.at(-1).y === goal.y) return goal;
  }
  return null;
}
