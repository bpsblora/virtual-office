// Speed uses floor pixels. Stride and the foot rig use source sprite pixels.
export const AVATAR_SCALE = 1.375; // 32 × 64 sprite -> 44 × 88 in the office
export const SPEED = { walk: 72, run: 222 };
export const STRIDE = { walk: 40, run: 88 };
export const rows = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
];
export const modelKeys = ["pria", "wanita", "hijab"];
const wrap = (x) => x - Math.floor(x);
const smooth = (t) => t * t * (3 - 2 * t);

export function restFrame(key, ms) {
  // Hold the quiet poses. Frame 3 is a brief blink rather than a full beat.
  const t = ms % (key === "sit" ? 3620 : 3180);
  if (t < 570) return 0;
  if (t < 1190) return 1;
  if (t < 1770) return 2;
  if (t < 2190) return 1;
  if (t >= 2480 && t < 2590) return 3;
  if (key === "sit" && t >= 3100) return 1;
  return 0;
}
export function sheetIndex(key, ms) {
  return key === "walk" || key === "run"
    ? Math.floor((ms * SPEED[key] * 8) / (1000 * STRIDE[key] * AVATAR_SCALE)) % 8
    : key === "stand"
      ? 0
      : restFrame(key, ms);
}
export function facing(dx, dy, prior = 0) {
  const x = Math.abs(dx),
    y = Math.abs(dy);
  if (!x && !y) return prior;
  // Retain the dominant facing near a diagonal, even at fractional joystick speeds.
  return x > y * 1.07 || (x >= y * 0.93 && (prior === 1 || prior === 2)) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3;
}

export function newGait() {
  return { phase: 0, mode: "walk", row: 0, x: 0, y: 1, feet: [{}, {}], moving: false, settle: 0 };
}
export function resetFeet(g) {
  for (const f of g.feet) f.planted = false;
  g.settle = 0;
  g.moving = false;
}
export function step(g, dx, dy, elapsed, travel = Math.hypot(dx, dy), scale = 1) {
  const length = Math.hypot(dx, dy);
  if (!length || !elapsed) return false;
  const speed = travel / elapsed;
  const mode = speed > (g.mode === "run" ? 104 : 118) ? "run" : "walk";
  const row = facing(dx, dy, g.row);
  const x = dx / length,
    y = dy / length;
  if (row !== g.row || x * g.x + y * g.y < 0.65 || mode !== g.mode) {
    for (const f of g.feet) f.planted = false;
  }
  g.row = row;
  g.x = x;
  g.y = y;
  g.mode = mode;
  g.phase = wrap(g.phase + travel / (STRIDE[mode] * scale));
  g.moving = true;
  g.settle = 1;
  return true;
}

// Contact is centred on the loaded leg. The swing has heel lift followed by knee extension.
// In a frontal view the visible depth is shorter, so toe-off happens earlier.
export function feet(g, worldX = 0, worldY = 0) {
  const run = g.mode === "run",
    side = g.row === 1 || g.row === 2;
  const stride = STRIDE[g.mode];
  const reach = side ? (run ? 9.5 : 8.5) : run ? 5 : 4.5;
  const half = reach / stride;
  const center = run ? 0.125 : 0.22;
  for (let j = 0; j < 2; j++) {
    const f = g.feet[j],
      sign = j ? 1 : -1;
    const t = wrap(g.phase + j * 0.5 - center + 0.5) - 0.5;
    const on = Math.abs(t) <= half;
    const swing = wrap(t - half) / (1 - 2 * half);
    const u = on ? 0 : Math.min(1, swing);
    const apex = Math.sin(u * Math.PI);
    const front = on ? -t * stride : reach * (2 * smooth(u) - 1);
    const lift = apex * (run ? 7 : 4) * (1.22 - 0.54 * u);
    const offset = (g.row === 3 ? -sign : sign) * 4;
    let x = g.x * front + (side ? 0 : offset),
      y = g.y * front;
    if (on) {
      if (!f.planted) {
        f.wx = worldX + x;
        f.wy = worldY + y;
      }
      x = f.wx - worldX;
      y = f.wy - worldY;
    }
    f.pixelX = on ? Math.round(f.wx) - Math.round(worldX) : Math.round(x);
    f.pixelY = on ? Math.round(f.wy) - Math.round(worldY) : Math.round(y - lift);
    f.planted = on;
    f.x = x;
    f.y = y;
    f.lift = lift;
    f.front = front;
    f.knee = apex * (run ? 6 : 3);
  }
  return g.feet;
}
