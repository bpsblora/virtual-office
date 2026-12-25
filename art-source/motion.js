import { badge, sleeve, shirt } from "../js/profile/fabric.js";
import { drape } from "../js/systems/legs.js";
import { drawPerson } from "./people.js";
import { poses, canvas, specs } from "../js/systems/art.js";
import { newGait, feet, rows } from "../js/systems/gait.js";
import { block, limb, legs, beltY } from "../js/systems/legs.js";
const ink = "#251f32";
const seam = "#445367",
  shade = "#829ba8",
  cotton = "#e2ede4",
  white = "#fffdf1";

function arm(c, kind, shoulderX, shoulderY, elbowX, elbowY, wristX, wristY, far = false) {
  const veil = kind === "hijab",
    edge = veil ? "#804242" : "#894a46";
  const skin = veil ? "#d7825e" : kind === "pria" ? "#ea996c" : "#f3a374";
  const palm = veil ? "#edac7a" : kind === "pria" ? "#ffbd87" : "#ffcb96";
  limb(c, shoulderX, shoulderY, elbowX, elbowY, 5, seam, far ? shade : cotton, far ? null : white);
  limb(
    c,
    elbowX,
    elbowY,
    wristX,
    wristY,
    4,
    veil ? seam : edge,
    veil ? cotton : skin,
    far ? null : veil ? white : palm,
  );
  block(c, wristX - 2, wristY - 1, 4, 3, edge);
  block(c, wristX - 1, wristY - 2, 3, 4, edge);
  block(c, wristX - 1, wristY - 1, 2, 2, palm);
}
function seatedLegs(c, kind, row, look) {
  const cloth = look?.leg[2] ?? "#354664",
    lit = look?.leg[3] ?? "#4c6680",
    navy = look?.leg[1] ?? "#233045";
  const bare = look ? look.c.bottom !== "long" : kind !== "pria";
  const female = kind !== "pria",
    side = row === 1 || row === 2;
  c.save();
  if (row === 1) {
    c.translate(32, 0);
    c.scale(-1, 1);
  }
  for (let i = 0; i < 2; i++) {
    const x = side ? 14 + i : 12 + i * 8,
      knee = side ? 21 + i * 3 : x;
    const y = side ? 56 + i * 3 : row === 3 ? 55 : 59;
    limb(c, x, 46, knee, 48, 7, ink, cloth, i ? lit : null);
    limb(
      c,
      knee,
      48,
      knee,
      y - 3,
      6,
      bare ? (look?.skin[0] ?? "#894a46") : ink,
      bare ? (look?.skin[1] ?? "#d7825e") : navy,
      bare ? (look?.skin[2] ?? (kind === "hijab" ? "#edac7a" : "#ffbd87")) : cloth,
    );
    block(c, knee - 3, y - 2, side ? 9 : 7, 3, ink);
    block(c, knee - 2, y - 2, 5, 2, look?.shoe[2] ?? "#494154");
    block(c, knee - 1, y - 2, 2, 1, look?.shoe[3] ?? "#645468");
    if (look?.c.shoe) block(c, knee - 3, y, side ? 9 : 7, 1, "#fff4da");
  }
  if (look && ["skirt", "sarong"].includes(look.c.bottom)) {
    drape(c, look, side ? 18 : 16, 45, side, 1, 0, side ? 2 : 0, true);
  } else if ((!look && female) || row === 3) {
    const x = side ? 10 : 8,
      w = side ? 17 : 16;
    block(c, x, 45, w, 7, ink);
    block(c, x + 1, 45, w - 2, 6, cloth);
    block(c, x + 2, 47, w - 4, 1, lit);
    block(c, x + 2, 50, w - 4, 1, navy);
  }
  c.restore();
}
export function makeSheet(kind, mode, look = null, onlyRow = null, firstOnly = false) {
  const sheet = canvas(firstOnly ? 32 : specs[mode][0], onlyRow === null ? specs[mode][1] : 64),
    out = sheet.getContext("2d");
  const sit = mode === "sit",
    run = mode === "run",
    moving = run || mode === "walk";
  for (let row = 0; row < 4; row++) {
    if (onlyRow !== null && onlyRow !== row) continue;
    const art = look ? null : drawPerson(kind, row),
      head = drawPerson(kind, row, "head", false, look),
      closed = drawPerson(kind, row, "head", true, look);
    const side = row === 1 || row === 2,
      back = row === 3,
      dir = row === 1 ? -1 : 1;
    for (let frame = 0; frame < (firstOnly ? 1 : poses[mode].cols); frame++) {
      const img = canvas(32, 64),
        c = img.getContext("2d"),
        phase = frame / 8;
      const breath = frame === 1 || frame === 2 ? 1 : 0,
        shift = frame === 2 ? 1 : 0;
      if (!look && mode === "idle" && frame === 0) {
        out.drawImage(art, 0, row * 64);
        continue;
      }
      if (!look && mode === "idle") {
        // The pelvis and both feet stay put during the breath.
        c.drawImage(art, 0, 40, 32, 24, 0, 40, 32, 24);
        c.drawImage(art, 0, 29, 32, 12, 0, 29 - breath, 32, 12 + breath);
        c.drawImage(art, 0, 0, 32, 29, 0, -breath, 32, 29);
        if (frame === 3) {
          c.clearRect(0, 0, 32, 27);
          c.drawImage(closed, 0, 0);
          if (back) {
            block(c, 12, 37, 6, 1, "#b9d0d0");
            block(c, 13, 38, 4, 1, cotton);
          }
        }
        if (shift) {
          if (back) {
            block(c, 13, 36, 6, 1, "#b9d0d0");
            block(c, 16, 36, 3, 1, cotton);
          } else if (side) {
            block(c, 14, 34, 3, 1, white);
            block(c, 14, 35, 1, 1, white);
          } else {
            block(c, 13, 37, 6, 1, "#156575");
            block(c, 14, 38, 3, 1, white);
          }
        }
      } else {
        const belt = moving ? beltY(mode, frame) : sit ? 46 : 42;
        const bob = belt - 42;
        const swing = moving ? Math.cos(2 * Math.PI * (phase - (run ? 0 : 0.04))) : 0;
        const sway = moving && !side ? Math.round(Math.sin(phase * 2 * Math.PI)) : 0;
        // Keep the walking head over the shoulder line. Only a jog leads by one pixel.
        const lean = side ? dir * (moving ? Number(run) : 1 + shift) : sit && back && shift ? 1 : sway;
        const headY = moving ? Math.max(-3, bob - 1) : bob - breath;
        const dy = bob - (moving ? 0 : breath);
        const bendArm = (near, x, y, ex, ey, wx, wy) => {
          if (look) sleeve(c, look, x, y, ex, ey, wx, wy, side && !near, side ? near : near !== back);
          else arm(c, kind, x, y, ex, ey, wx, wy, side && !near);
        };
        const hand = (near) => {
          if (!moving && !sit) {
            const sign = near ? 1 : -1,
              x = side ? 16 : 16 + sign * (kind === "pria" ? 9 : 8);
            bendArm(near, x, 33 + dy, x, 37 + dy, x + (side ? dir * shift : 0), 43 - breath);
          } else if (side) {
            const value = (near ? swing : -swing) * dir;
            const x = 16 + (moving ? lean : Math.round(lean * 0.5)),
              y = 33 + dy;
            let ex = x + dir * Math.round(value * (run ? 6 : 4) - (run ? 2 : 1)),
              ey = y + (run ? 4 : 5) - Math.round(Math.abs(value) * 2);
            let wx = x + dir * Math.round((run ? 3 : 1) + value * (run ? 7 : 6)),
              wy = y + (run ? 3 : 7) - Math.round(value * (run ? 4 : 1) + Math.abs(value) * 2);
            if (sit) {
              ex = x + dir;
              ey = y + 6;
              wx = x + dir * (8 + shift);
              wy = 45 - shift;
            }
            bendArm(near, x, y, ex, ey, wx, Math.min(belt - 1, wy));
          } else {
            const sign = near ? 1 : -1;
            const value = sign * swing;
            const x = 16 + sign * (kind === "pria" ? 8 : 7) + sway,
              y = 32 + dy;
            if (sit) bendArm(near, x, y, x + sign, y + 6, 16 + sign * (back ? 8 : 4 + shift), 45 - shift);
            else {
              const ex = x + sign * (run ? 2 : 1),
                ey = y + (run ? 5 : 6) - Math.round(Math.abs(value) * 2);
              const wx = back
                  ? x + sign * Math.round(1 - value)
                  : x - sign * Math.round((run ? 2 : 1) + value * 2),
                wy = y + (run ? 6 : 8) - Math.round(value * 2 + Math.abs(value) * 2);
              bendArm(near, x, y, ex, ey, wx, Math.min(belt - 1, wy));
            }
          }
        };
        if (moving) {
          const g = newGait();
          g.row = row;
          g.mode = mode;
          g.phase = phase;
          g.settle = 1;
          [g.x, g.y] = rows[row];
          feet(g);
          legs(c, kind, g, frame, true, look);
        } else if (sit) seatedLegs(c, kind, row, look);
        else {
          const g = newGait();
          g.row = row;
          g.mode = "idle";
          for (const f of g.feet) Object.assign(f, { x: 0, y: 0, pixelX: 0, pixelY: 0, knee: 0, lift: 0 });
          legs(c, kind, g, 0, true, look);
        }
        if (side || back) hand(false);
        if (back) hand(true);
        if (look) shirt(c, look, row, 16 + sway, 29 + dy, belt, swing);
        else {
          const width = side ? 11 : 14;
          const offset = side ? (row === 1 ? 10 : 11) : 9;
          block(c, 16 - width / 2 + sway, 29 + dy, width, 14 + breath, seam);
          c.drawImage(art, offset, 28, width, 15, offset + sway, 28 + dy, width, 15 + (moving ? 0 : breath));
          if (side) {
            block(c, 13, 32 + dy, 6, 10 + breath, cotton);
            block(c, row === 1 ? 18 : 12, 34 + dy, 2, 7, shade);
          } else if (moving && !back) {
            // ID card lags the torso slightly.
            const x = 13 + sway + Math.round(-swing);
            block(c, 12 + sway, 36 + dy, 8, 5, cotton);
            block(c, x, 36 + dy, 6, 5, "#15425a");
            block(c, x + 1, 37 + dy, 4, 3, white);
            block(c, x + 1, 37 + dy, 2, 2, "#23988f");
            block(c, x + 4, 38 + dy, 1, 1, "#ffbd51");
          }
        }
        if (!side && !back) hand(false);
        if (!back) hand(true);
        if (moving && kind !== "hijab") {
          block(c, 13 + sway, 27 + dy, 6, 2, look?.skin[0] ?? "#944c45");
          block(c, 14 + sway, 27 + dy, 4, 2, look?.skin[1] ?? "#e9966d");
        }
        c.drawImage(!moving && frame === 3 ? closed : head, !sit && !moving ? 0 : lean, headY);
        if (look?.c.style === 3) badge(c, look, row, 16 + sway, 29 + dy, swing);
      }
      out.drawImage(img, frame * 32, onlyRow === null ? row * 64 : 0);
    }
  }
  return sheet;
}
