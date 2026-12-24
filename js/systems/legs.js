// Rasterise the hip, bent knee, shin and shoe in local pixels. Same rig for sheets and Phaser.
const ink = "#251f32";
const skin = ["#894a46", "#ea996c", "#ffbd87"],
  tan = ["#804242", "#d7825e", "#edac7a"];
export function block(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
export function limb(c, x, y, endX, endY, width, line, fill, light) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(endX - x), Math.abs(endY - y))));
  const radius = width >> 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i <= n; i++) {
      const px = Math.round(x + ((endX - x) * i) / n) - radius,
        py = Math.round(y + ((endY - y) * i) / n) - radius;
      const s = width - 2 * pass;
      block(c, px + pass, py + pass, s, s, pass ? fill : line);
      if (pass && light) block(c, px + 1, py + 1, 1, s, light);
    }
  }
}
const bounce = { walk: [1, 0, -1, 0], run: [0, 1, -1, -3] };
export function beltY(mode, frame) {
  return 42 + bounce[mode][frame % 4];
}
export function drape(c, look, waist, hy, side, facing, sway, flare, seated = false) {
  const sarong = look.c.bottom === "sarong",
    batik = look.c.pattern === 1;
  const h = sarong ? (seated ? 10 : 14) : seated ? 7 : 10;
  const [edge, shadow, base, bright, pale] = look.leg;
  for (let i = 0; i < h; i++) {
    const radius = (side ? 5 : 6) + Math.round(((1 + flare) * i) / (h - 1)) + (seated ? 2 : 0);
    const mid = waist + (side ? -facing : 0) * Math.round(i / 10),
      x = mid - radius,
      y = hy + i;
    block(c, x, y, 2 * radius, 1, edge);
    if (i === h - 1) break;
    block(c, x + 1, y, 2 * radius - 2, 1, i === h - 2 ? shadow : base);
    if (!sarong) {
      block(c, x + 2, y, 1, 1, bright);
      block(c, mid + 1 + Math.round((sway * i) / 8), y, 1, 1, shadow);
      if (!side) block(c, mid - 3, y, 1, 1, bright);
    } else {
      for (let k = 1; k < 2 * radius - 1; k++) {
        const j = k - radius + 12;
        const motif = batik
          ? (j + i) % 5 === 0 || (j - i + 15) % 5 === 0
            ? shadow
            : (j + 2 * i) % 5 === 0
              ? "#d99c50"
              : null
          : j % 5 === 0 || i % 5 === 1
            ? shadow
            : j % 5 === 1 || i % 5 === 2
              ? bright
              : null;
        if (motif) block(c, x + k, y, 1, 1, motif);
      }
      block(c, mid - 2, y, 1, 1, edge);
      if (i === h - 3) block(c, x + 1, y, 2 * radius - 2, 1, batik ? "#d99c50" : pale);
    }
  }
}
export function legs(c, kind, g, frame, compact = false, look = null) {
  const navy = look?.leg[1] ?? "#233045",
    cloth = look?.leg[2] ?? "#354664",
    lit = look?.leg[3] ?? "#4c6680";
  const shoe = look?.shoe[2] ?? "#333044",
    glint = look?.shoe[3] ?? "#645468";
  const bottom = look?.c.bottom;
  const standing = g.mode === "idle";
  const female = kind !== "pria",
    back = g.row === 3,
    side = g.row === 1 || g.row === 2;
  const facing = g.row === 1 ? -1 : 1,
    run = g.mode === "run",
    amount = g.settle;
  const hy = standing ? 43 : beltY(g.mode, frame) + 1,
    skinTone = look?.skin ?? (kind === "hijab" ? tan : skin);
  const leftFirst = side ? g.row === 2 : g.feet[0].y - g.feet[0].lift < g.feet[1].y - g.feet[1].lift;
  const sway = Math.round(Math.sin(g.phase * Math.PI * 2) * amount);
  const waist = 16 + (side ? 0 : sway);
  for (let z = 0; z < 2; z++) {
    const i = leftFirst ? z : 1 - z,
      foot = g.feet[i],
      sign = (i ? 1 : -1) * (back ? -1 : 1);
    const hipX = waist + (side ? 0 : sign * 3);
    const ankleX = 16 + (side ? 0 : sign * 4) * (1 - amount) + foot.pixelX * amount;
    const ground = 59 + foot.pixelY * amount;
    const x = Math.round(ankleX),
      y = Math.round(compact ? Math.min(61, ground) : ground);
    const ahead = side ? facing : 0;
    const bend = foot.knee * amount + (foot.planted ? (run ? 2.5 : 1.5) : 1);
    const kneeX = Math.round((hipX + x) * 0.5 + ahead * bend);
    const kneeY = Math.round((hy + y - 3) * 0.5 - (side ? 0 : foot.knee * 0.5 * amount));
    const shade = z ? cloth : navy,
      bright = z ? lit : cloth;
    limb(c, hipX, hy + 1, kneeX, kneeY, 7, ink, shade, bright);
    if (look ? bottom !== "long" : female) {
      limb(c, kneeX, kneeY, x, y - 3, 5, skinTone[0], skinTone[1], z ? skinTone[2] : null);
    } else {
      limb(c, kneeX, kneeY, x, y - 4, 6, ink, shade, bright);
      block(c, x - 2, y - 5, 4, 2, navy);
    }
    if (bottom === "short") {
      block(c, kneeX - 3, kneeY - 2, 6, 2, cloth);
      block(c, kneeX - 3, kneeY, 6, 1, navy);
    }
    const toe = side ? ahead : 0;
    let sx = x - 3 + toe;
    if (compact) sx = Math.max(1, Math.min(24, sx));
    block(c, sx, y - 2, 7, 3, ink);
    block(c, sx + 1, y - 3, 5, 2, ink);
    block(c, sx + 1, y - 2, 5, 2, z ? shoe : (look?.shoe[1] ?? navy));
    block(c, sx + 2 + toe, y - 2, 2, 1, z ? glint : (look?.shoe[3] ?? cloth));
    if (look?.c.shoe) {
      block(c, sx, y, 7, 1, "#fff4da");
      block(c, sx + 2, y - 2, 3, 1, "#ffefd1");
    }
  }
  if (look && (bottom === "sarong" || bottom === "skirt")) {
    const flare = side ? Math.round(Math.abs(g.feet[0].x - g.feet[1].x) * amount * 0.16) : 1;
    drape(c, look, waist, hy, side, facing, sway, flare);
  } else if (!look && female) {
    const flare = side ? Math.round(Math.abs(g.feet[0].x - g.feet[1].x) * 0.16) : 1;
    for (let i = 0; i < 10; i++) {
      const radius = (side ? 5 : 6) + Math.round(((1 + flare) * i) / 9);
      const mid = waist + (side ? -facing : 0) * Math.round(i / 8);
      block(c, mid - radius, hy + i, radius * 2, 1, ink);
      if (i === 9) break;
      block(c, mid - radius + 1, hy + i, 2 * radius - 2, 1, i === 8 ? navy : cloth);
      block(c, mid - radius + 2, hy + i, 1, 1, lit);
      block(c, mid + 1 + Math.round((sway * i) / 8), hy + i, 1, 1, navy);
      if (!side) block(c, mid - 3, hy + i, 1, 1, lit);
    }
  } else block(c, waist - 5, hy, 10, 3, cloth);
}
