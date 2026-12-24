// Decorations are baked into the floor once. Keep the walkable span of each doorway clear.
export function daylight(r, map) {
  const [left, top, right, bottom] = map.building;
  for (const [x, y, u, v] of map.windows) {
    const vertical = x === u;
    if (vertical ? x !== left && x !== right : y !== top && y !== bottom) continue;
    const edge = vertical ? x : y,
      near = edge === left || edge === top;
    const start = vertical ? y : x,
      length = vertical ? v - y : u - x;
    for (let i = 0; i < 18; i++) {
      const depth = 10 + i * 4,
        shift = (near ? 1 : -1) * i * 2;
      const light = ["#fff4b94a", "#fff6c337", "#fff6c324", "#fff6c313"][Math.floor(i / 5)];
      for (let j = 0; j < length - 8; j += 32) {
        const span = Math.min(28, length - 6 - j);
        const along = start + j + 4 + shift,
          across = edge + (near ? depth : -depth - 4);
        if (vertical) r(across, along, 4, span, light);
        else r(along, across, span, 4, light);
      }
    }
  }
}

const edge = "#734640",
  gold = "#e5a563",
  shine = "#fff1c0",
  jade = "#317366",
  deep = "#20494b";
function post(r, x, y, h) {
  r(x - 10, y - h, 20, h + 1, edge);
  r(x - 8, y - h + 2, 16, h - 3, gold);
  r(x - 7, y - h + 2, 4, h - 4, shine);
  r(x + 5, y - h + 2, 3, h - 4, "#b97249");
  for (const offset of [y - h, y - 8]) {
    r(x - 11, offset, 22, 9, edge);
    r(x - 9, offset + 1, 18, 6, gold);
    r(x - 9, offset + 1, 18, 2, shine);
  }
}
export function trim(r, map) {
  const [left, top, right, bottom] = map.building;
  for (const x of [left, right]) {
    post(r, x, top + 6, 84);
    post(r, x, bottom + 6, 35);
  }
  for (const [x, y, u, v] of map.windows) {
    if (x === u) {
      for (const t of [y, v - 4]) {
        r(x - 9, t, 18, 5, edge);
        r(x - 8, t + 1, 16, 2, shine);
      }
    } else {
      const h = y === top ? 52 : 14,
        start = y - (y === top ? 62 : 19);
      for (const t of [x, u - 5]) {
        r(t, start, 5, h, "#835a50");
        r(t + 1, start + 1, 3, h - 2, shine);
      }
      r(x - 2, start + h, u - x + 4, 3, gold);
      r(x, start + h, u - x, 1, shine);
    }
  }
  for (const [x, y, u, v] of map.doors) {
    if (x === u) {
      for (const t of [y, v - 12]) {
        r(x - 12, t, 24, 12, edge);
        r(x - 10, t + 1, 20, 9, gold);
        r(x - 9, t + 2, 18, 5, shine);
        r(x - 5, t + 2, 10, 5, jade);
      }
      for (const t of [y + 16, v - 21]) {
        r(x - 7, t, 14, 5, edge);
        r(x - 6, t + 1, 12, 2, shine);
      }
    } else {
      for (const t of [x, u]) {
        post(r, t, y + 6, y === top ? 84 : y === bottom ? 35 : 44);
        r(t - 6, y - 18, 12, 13, deep);
        r(t - 5, y - 17, 10, 10, jade);
        r(t - 3, y - 14, 6, 4, shine);
      }
    }
  }
  if (map.floor === 1) {
    // Woven entrance mat with a stepped diamond border.
    const x = 1117,
      y = 1406;
    r(x - 76, y - 35, 152, 76, "#6e393538");
    for (const [inset, color] of [
      [0, deep],
      [2, jade],
      [6, "#f4c47d"],
      [8, jade],
      [16, "#90b88c"],
      [18, "#255e56"],
    ])
      r(x - 76 + inset, y - 38 + inset, 152 - 2 * inset, 76 - 2 * inset, color);
    for (const side of [-1, 1]) {
      for (let i = -6; i <= 6; i++) r(x + i * 10 - 2, y + side * 26 - 2, 4, 4, shine);
      for (let i = -8; i <= 8; i++) r(x + side * 79 - 3, y + i * 4, 6, 2, "#f5ce91");
    }
    for (const cx of [x - 36, x, x + 36])
      for (let j = -4; j <= 4; j++) {
        const dx = 3 * (4 - Math.abs(j));
        for (const dir of [-1, 1]) r(cx + dir * dx - 2, y + j * 3 - 2, 5, 4, cx === x ? shine : "#85bb94");
      }
    r(x - 3, y - 3, 7, 7, gold);
  }
}

export function stairTrim(r, map) {
  const { x, y } = map.stair,
    up = map.floor === 1;
  if (!up) {
    // Interior of the well, visible through the upper guard rail.
    for (let i = 0; i < 8; i++) r(x + 54 + i * 5, y - 188 + i * 6, 126 - i * 7, 120 - i * 4, "#080e1b18");
    for (let i = 0; i < 6; i++) {
      r(x + 191, y - 187 + i * 23, 74, 4, "#ffdaa25e");
      r(x + 191, y - 172 + i * 23, 74, 4, "#39263a50");
    }
    for (let i = 0; i < 3; i++) post(r, x + 48 + i * 108, y - 2, 64);
  }
  for (const s of [-1, 1]) {
    r(x + s * 30 - 2, y - 258, 4, 246, "#422d4150");
    for (let j = 0; j < 11; j++) r(x + s * 29 - 2, y - 253 + j * 22, 4, 3, shine);
    post(r, x + s * 41, y - 2, 30);
  }
  // Destination arrow, inlaid into the stair rather than the walking lane.
  const cy = y - 106;
  r(x - 20, cy - 19, 40, 41, deep);
  r(x - 18, cy - 17, 36, 36, gold);
  r(x - 16, cy - 15, 32, 32, jade);
  for (let j = 0; j < 6; j++) r(x - 2 - 2 * j, cy + (up ? 1 : -1) * (j * 2 - 10), 5 + j * 4, 3, shine);
  r(x - 3, cy + (up ? 0 : -9), 7, 12, shine);
}
