import { headDetails } from "../js/profile/fabric.js";
// Hand-pixelled silhouettes. Rows in stamp() are centred on x=16 unless x is supplied.
import { canvas } from "../js/systems/art.js";
const colors = {
  k: "251f32",
  n: "333044",
  m: "494154",
  h: "645468",
  l: "90717a",
  b: "894a46",
  d: "c87556",
  s: "ea996c",
  f: "ffbd87",
  a: "ffda9b",
  r: "f08b71",
  i: "382533",
  j: "8a4f34",
  v: "ce645d",
  p: "233045",
  u: "354664",
  w: "4c6680",
  z: "738ba0",
  o: "445367",
  g: "829ba8",
  t: "b9d0d0",
  c: "e2ede4",
  x: "fffdf1",
  e: "15425a",
  q: "156575",
  y: "23988f",
  Y: "6ac6af",
  G: "ffbd51",
  L: "ffed98",
};
export function drawPerson(kind, row, part = "all", blink = false, look = null) {
  let section = "legs";
  const img = canvas(32, 64),
    ctx = img.getContext("2d");
  const female = kind !== "pria",
    veil = kind === "hijab",
    side = row === 1 || row === 2,
    back = row === 3;
  const palette = { ...colors };
  if (kind === "wanita")
    Object.assign(palette, { n: "44283a", m: "67374a", h: "874654", l: "c06a5d", f: "ffcb96", s: "f3a374" });
  if (veil)
    Object.assign(palette, {
      n: "173c51",
      m: "1b596b",
      h: "247c81",
      l: "58b39f",
      f: "edac7a",
      s: "d7825e",
      b: "804242",
      d: "b76450",
    });
  if (row === 1) {
    ctx.translate(32, 0);
    ctx.scale(-1, 1);
  }
  const longHair = look ? veil || look.c.cut !== 0 : female;
  if (look) Object.assign(palette, look.colors);
  function r(x, y, w, h, key) {
    if (part !== "all" && part !== section) return;
    ctx.fillStyle = "#" + palette[key];
    ctx.fillRect(x, y, w, h);
  }
  function stamp(y, pattern, x) {
    for (const line of pattern.trim().split("\n")) {
      const pixels = line.trim(),
        start = x ?? 16 - Math.floor(pixels.length / 2);
      for (let i = 0; i < pixels.length; i++) if (pixels[i] !== ".") r(start + i, y, 1, 1, pixels[i]);
      y++;
    }
  }
  if (part !== "head") {
    // Legs, hems and shoes.
    if (side) {
      stamp(
        41,
        `
  kppuuuuuppk
  kpuwwwuuupk
  kpuwwuuuppk
  kpuwuuupkk
  kpuwuuuppk
  kpuuuuuupk
  kpuuuwuupk
  kppuwuuppk
  kpuuwuuupk
  kpuuuuuupk
  kpuwuuupk
  kpuwuuupk
  kpuuuuupk
  kpuuppppk
  kpppppppk
  kknnnnnkk
  knmmnnnnnkk
  knnnnnnmmmnk
  kkkkkkkkkkkk`,
        11,
      );
      if (female) {
        r(13, 50, 6, 6, "b");
        r(14, 51, 4, 5, "s");
        r(16, 51, 2, 5, "f");
        stamp(
          41,
          `
  kpuwwuuupk
  kpuuwuuupk
  kpuuwuuuupk
  kpuuwuuuupk
  kppuwuupuuk
  kpuuwuupupk
  kpuuwuupupk
  kpuuwuupuuk
  kpuuwuupuupk
  kpuuuuuupppk
  kppppppppppk
  kkkkkkkkkkkk`,
          10,
        );
        r(12, 56, 7, 1, "k");
        r(18, 57, 2, 1, "m");
      }
    } else {
      if (!female)
        stamp(
          41,
          `
 kpuuuuuuuuuppk
 kpuwwuuuuuuupk
 kpuuwuuppuwupk
 kpuuuupppuuupk
 kpuuuukkpuuupk
 kpuuupkkpuuupk
 kpwuupkkpuwupk
 kpuwupkkpuuupk
 kpuuupkkpuuupk
 kpuuppkkppuupk
 kpuwupkkpuuupk
 kpuwupkkpuwupk
 kpuuupkkpuuupk
 kpuuupkkpuuupk
 kppppk..kppppk
 knnnnk..knnnnk
 knmmnnk..knmmnnk
 knnnnnk..knnnnnk
 kkkkkkk..kkkkkkk`,
        );
      else
        stamp(
          41,
          `
 kpuuwuuuuupk
 kpuwwwuuuuupk
 kpuwwwuuuuuppk
 kpuuwuuwuupupk
 kpuuwuuwuupupk
 kpuuwuuwuupupk
 kpuuuwuuwuupupk
 kpuuwuuuwuuupupk
 kpuuwuuuwuuupupk
 kpuuwuuuwuuupupk
 kpuuuuuuuuuppppk
 kppppppppppppppk
 kkkkkkkkkkkkkkkk
 bsffb..bsffb
 bsffb..bsffb
 bsssb..bsssb
 kmmnnk..kmmnnk
 knnnnk..knnnnk
 kkkkkk..kkkkkk`,
        );
    }
    section = "shirt";
    // White office shirt with a teal lanyard, pen and ID.
    if (side) {
      stamp(
        27,
        `
   bddssb
   bssffb
   ogttccgo
   ogtcxxctgo
   ogtcxxxctyo
   otcxcccxcyo
   otcxctcxctyo
   otcxctcxcteo
   ogtcctgccteqo
   ogttctgtctGqo
   ogttgggtcttqo
   ogccctgtcctgo
   oggcctgtccgo
   ogtgttgtctgo
   ogggggggggo
   kpppppppppk`,
      );
      stamp(
        32,
        veil
          ? `
   ottgo
   otccgo
   otcxgo
   otccgo
   otccgo
   otctgo
   otctgo
   ogctgo
   ogttgo
   oggggo
   bsfsb
   bffsb
   bssb`
          : `
   ottgo
   otccgo
   otcxxo
   otccgo
   ogttgo
   oggggo
   bsfsb
   bsfsb
   bsfsb
   bsfsb
   bffsb
   bffsb
   bssb`,
        13,
      );
    } else {
      stamp(
        27,
        `
   bddddb
   bssffb
   oogtssctoo
   ogctxgttgxtcgo
   ogtxxxccxxxcttgo
   otxxctccgcccxctgto
   otxxctccgcccxctgto
   otctgtcxgccctgtggo
   ogttgtcxgccctgtggo
   oggggtcxgccctggggo
   ogtcccxgcccctgo
   otcccccgcccctgo
   otcccccgcccttgo
   ogtccccgtctttgo
   ogtttctgttttggo
   oggggggggggggo
   kpppppGGpppppk`,
      );
      for (const x of [6, 23]) {
        let xx = female ? x + (x === 6 ? 1 : -1) : x;
        stamp(
          31,
          `
   ..oo
  .oto
  occto
  oxcgo
  occto
  otcto
  ogggo`,
          xx - 1,
        );
        if (veil)
          stamp(
            37,
            `
   otcto
   otcto
   otcto
   ogtgo
   ogggo`,
            xx - 1,
          );
        const y = veil ? 42 : 38;
        r(xx - 1, y, 5, 44 - y, "b");
        r(xx, y, 3, 44 - y, "s");
        r(xx, y + 1, 2, 43 - y, "f");
        r(xx, 44, 3, 1, "b");
        r(xx + 1, 42, 2, 1, "a");
      }
      if (!back) {
        stamp(
          29,
          `
  otxsdxto
  octggtco
  .qtxxto.
  .yoccoy.
  .qy..yq.
  ..y..q..
  ..qyye..
  ...eq...
  .eeqqee.
  .eYxxGe.
  .exccxe.
  .eYxqqe.
  .eeeeee.`,
          12,
        );
        r(9, 34, 3, 1, "o");
        r(10, 33, 1, 1, "G");
        r(20, 34, 3, 1, "g");
        r(21, 33, 1, 1, "q");
      } else {
        r(11, 31, 10, 8, "c");
        r(11, 33, 10, 1, "t");
        r(15, 34, 1, 5, "t");
        r(14, 42, 4, 1, "p");
      }
    }
  }
  section = "head";
  // Back of the hair or scarf, layered between shirt and face.
  if (female && !back && veil)
    stamp(
      27,
      `
  knhmmn........nmmnk
  knhmmmk......kmmmnk
  knnhhmnkkkkkknmmnnk
  .knmhhlhmmmnnmmmnk
  .knmmhhmmmmnmnnnk
  ..knnmmmhmmmnnnk
  ....knnnmmmnnk
  ......kkkkkk`,
      side ? 5 : 6,
    );
  if (!back) {
    if (!side) {
      stamp(
        12,
        `
   bbbbbbbbbbbb
   bdssssssssssdb
   bdssffffffffffdb
   bdsffffffffffffsdb
   bsffffffffffffffsb
   bsffffffffffffffsb
   bsffffffffffffffsb
   bsffffffffffffffsb
   bdbsffffffffffffffsbdb
   bsdsffffffffffffffsdsb
   bdbsffffffffffffffsbdb
   bsffffffffffffffsb
   bssffffffffffffssb
   bdssffffffffffssdb
   bdsssffffffffssb
   bdssssssssssdb
   bddddddddb`,
      );
      for (const x of [9, 19]) {
        r(x, 17, 4, 1, female ? "b" : "n");
        r(x + (x === 9 ? -1 : 4), 18, 1, 1, "d");
        r(x, 20, 4, 3, "x");
        r(x, 19, 4, 1, "i");
        r(x + (x === 9 ? 1 : 0), 20, 3, 3, "i");
        r(x + (x === 9 ? 1 : 0), 22, 2, 1, "j");
        r(x + 1, 20, 1, 1, "x");
        if (female) {
          r(x + (x === 9 ? -1 : 4), 19, 1, 1, "i");
          r(x + (x === 9 ? -1 : 4), 18, 1, 1, "i");
          r(x, 19, 4, 1, "k");
          r(x + 1, 23, 2, 1, "d");
          r(x, 22, 1, 1, "j");
        }
        r(x + (x === 9 ? -1 : 2), 23, 3, 1, "r");
      }
      r(15, 23, 1, 1, "s");
      r(15, 25, 3, 1, female ? "v" : "b");
      r(14, 24, 1, 1, "d");
      r(18, 24, 1, 1, "d");
    } else {
      stamp(
        13,
        `
    bbbbbbbbbbbbb
    bddssssssssssbb
    bdssffffffffffsb
    bssffffffffffffb
    bsssffffffffffffb
    bsssffffffffffffb
    bsssffffffffffffb
    bsssffffffffffffb
    bsssffffffffffffsb
    bsssfffffffffffffb
    bsssffffffffffffb
    bsssffffffffffffb
    bddssffffffffffsb
    .bddssffffffffsb
    ...bddsssssssdb
    .....bbbbbbbb`,
        9,
      );
      r(20, 17, 4, 1, "n");
      r(20, 19, 4, 1, "i");
      r(20, 20, 4, 3, "x");
      r(21, 20, 3, 3, "i");
      r(21, 22, 2, 1, "j");
      r(21, 20, 1, 1, "x");
      r(18, 23, 3, 1, "r");
      r(22, 25, 3, 1, "b");
      if (female) r(19, 18, 1, 2, "i");
    }
  }
  const crown = `
   kkkkkkkkkk
   knmmmmmmmmnnkk
   knmhhhhhmmmmmmnnkk
   knmhhllhhhhmmmmmmnnk
   kmhhhhhmmmmhhmmmmmnnk
   kmhlhmmmmmmmmmhhmmmnnk
   knhhmmmmmnnmmmmmmmmnnk`;
  stamp(6, crown);
  if (back) {
    stamp(
      13,
      `
 knhmmmmmmmmmmmmmmmnmnk
 knmmhmmmmmmmmmmmmmmnnk
 knmhmmmmmmmmmmmmmnmnnk
 knhmmmmmmmmmmmmmnmmnnk
 knhmmmmmmmmmmmnmmmmnnk
 knmhmmmmmmmmnmmmmmmnnk
 knmhmmmmmmmnmmmmmmnnnk
 knmmhmmmnmmmmmmmmnnnnk
 knmmmnmmmmmmnmmnnnnk
 knmmmmmmmmmnmnmnnnnk
 knnmmnmmmnmmnnnnnk
 knnnnmmnnnnnnnnnnk
 knnnnnnnnnnnnnnk
 kkkkkkkkkkkkkk`,
    );
    if (longHair)
      stamp(
        23,
        `
 knhmmnmmmmmmmmmmnnnk
 knhmmnmmmhmmmmmmnnnk
 knhmmnmmmhmmmmmmnnnk
 knhmmnmmmhmmmnmmnnnk
 knhmmnmmmhmmmnmmnnnk
 knhmmnmmmhmmmnmmnnnk
 knmmmnnmmhmmmnmmnnnk
 knnmmmnnmmmmnmmmnnk
 knnnmmmmnnmmmmmnnk
 knnnnnmmmmmnmnnnk
 knnnnnnnnnnnnnk
 kkkkkkkkkkkk`,
      );
  } else if (side) {
    stamp(
      13,
      `
 knhmmmmmnnmmmmmnnmmnnk
 knhhmmmmmmnmmmmnnnmmnk
 knmmmmnmmmmnnmmnkknnnk
 knmmnmmmmmnnnnnkb..kk
 knmmmnmmnnnmmnk
 knmmnmmnnnmmnnk
 knnmmnmmnnmmnk
 knnnmmnknnmnk
 knnnnmknnmnk
 .knnnknnnnk
 .knnnnnnnk
 ..knnnnnk
 ...kkkkk`,
      5,
    );
    if (!veil)
      stamp(
        19,
        `
  bbkk
 bssbk
 bfdsk
 bssbk
 .bbk`,
        13,
      );
    if (longHair)
      stamp(
        16,
        `
 knhmmmnnnnk
 knhmmmmnnnk
 knmhmmmmnnk
 knmhmmmnnnk
 knmhmmmnnnk
 knmmmmmmnnk
 knmmmmmnnnk
 knmmmmmmnnk
 knhmmmmnnnk
 knhmmmmmnnk
 knhmmmmmnnk
 knhmmmmmnnk
 knmhmmmmnnk
 knmhmmmnmnk
 knmmmmnmmnk
 knnmmnmmnnk
 .knnmmmnnk
 ..knnnnnk
 ...kkkkk`,
        5,
      );
  } else if (veil)
    stamp(
      13,
      `
 knhmmnnkkbbbbkknnmmnnk
 knhmnkb........bknmnnk
 khhmkb..........bknmnk
 khmmk............knmnk
 khmnk............knmnk
 khmnk............knmnk
 khmnk............knmnk
 khmnk............knmnk
 khmmk............knmnk
 knhmk............kmnnk
 knhmnk..........knmnnk
 knhmmk..........kmmnnk
 knnhmnk........knmnnnk
 .knnhhmkb....bknmmnnk
 .knnmhhmkbbbbknmmnnk
 ..knmmhmmnnknmmnnnk
 ...knnmmmmhmmmmnnk`,
      5,
    );
  else {
    stamp(
      13,
      `
 knhmmmmmnmmmmnnmmmmnnk
 knmmmmnnmmmnknnnmmmnnk
 knmmmnknmnkbdbknnmmnnk
 knmmnkbkkbs...dbknmnnk
 knmnkb..........bknmnk
 knmnk............knmnk
 knnk..............knnk
 .knk..............knk
 ..k................k`,
      5,
    );
    if (longHair)
      for (const x of [5, 23])
        stamp(
          17,
          `
  kmnk
  khmk
  khmk
  kmnk
  kmnk
  kmnk
  kmnk
  khmk
  kmnk
  kmnk
  kmnk
  knnk
  knk`,
          x,
        );
    else
      stamp(
        5,
        `
   ...kk...kk
   .kknnnkknnkkk
   knmmmmmmnnnnnk`,
        9,
      );
  }
  if (!female) {
    if (!back && !side && (!look || !longHair))
      stamp(
        8,
        `
    ...knmhmmmmnnmmnk
    .knmmhhllhhmmmnnnnk
    knmhhmmmhmmmmmnmmnnk
    khhmmhmmmmmmnnnmmnnk
    kmmnmmmmmnnnkkknmmnk
    knmmnmmnnnkbbssbknnk
    knnnmnnkkbssfffsskmmk
    kmnknkbssfffffffsbnnk
    knk.kbfffffffffffbknk`,
        6,
      );
    if (!back && !side) {
      r(10, 17, 3, 1, "n");
      r(19, 17, 3, 1, "n");
      r(10, 16, 2, 1, "n");
      r(20, 16, 2, 1, "n");
    }
  } else if (!back && !side) {
    if (!veil && longHair) {
      stamp(
        23,
        `
   kmnk
   khmnk
   khmnk
   khmnk
   kmnmk
   kmnmk
   kmhmk
   kmhnk
   kmnnk
   knnk
   .knk
   .kk`,
        5,
      );
      stamp(
        23,
        `
   kmnk
   knmk
   knmk
   knmnk
   knmnk
   knhmk
   knmmk
   knnnk
   .knnk
   .knk
   ..k`,
        23,
      );
    } else {
      if (veil) r(21, 30, 2, 2, "G");
      if (veil) r(21, 30, 1, 1, "L");
    }
    for (const x of [9, 19]) {
      r(x, 19, 4, 1, "k");
      r(x === 9 ? 8 : 23, 18, 1, 2, "k");
      r(x === 9 ? 7 : 24, 18, 1, 1, "k");
      r(x === 9 ? 9 : 21, 23, 2, 1, "r");
    }
  }
  if (side && veil)
    stamp(
      21,
      `
 .kmmk
 .khmnk
 .khmnk
 .khmmnk
 .kmhmmnk
 .kmhhmmnkkk
 .knmhhhmmmnk
 .knmmhhhmnk
 .knnnnmmnk
 .knnmmmmnk
 .knmmmnnk
 ..knnnnk
 ...kkk`,
      13,
    );
  if (!side && back && veil)
    stamp(
      27,
      `
 knhmmhmmmmhmmmmmnnnk
 knnhmmhmmmmmmmnnmnnk
 .knmmmhhhmmmnnmmnnk
 .knmmnmmmmmmmnnmmnk
 ..knmmnnnmmmmmmmnnk
 ...knmmmnnmmmmnnnk
 ....knnnmmmmmnnnk
 .....knnnnnnnnk
 .......kkkkkk`,
      6,
    );
  if (blink && !back) {
    for (const x of side ? [20] : [9, 19]) {
      r(x, 19, 4, 4, "f");
      r(x, 21, 4, 1, "i");
      if (female && !side) {
        const edge = x === 9 ? 8 : 23;
        r(edge, 18, 1, 2, "s");
        r(edge, 20, 1, 1, "k");
      }
    }
  }
  if (look) headDetails(ctx, row, look, blink);
  // Solid underpainting inside the silhouette, including small gaps at the collar.
  ctx.globalCompositeOperation = "destination-over";
  r(8, 11, 16, 14, "n");
  r(12, 23, 8, 5, "b");
  if (part === "head") return img;
  section = "shirt";
  r(13, 28, 6, 3, "s");
  r(11, 31, 10, 10, "o");
  r(11, 40, 10, 6, "p");
  if (side) {
    r(6, 14, 10, 8, "n");
    if (female) r(7, 21, 8, 11, "n");
  } else if (female) {
    r(6, 15, 3, 13, "n");
    r(23, 15, 3, 13, "n");
  }
  ctx.globalCompositeOperation = "source-over";
  return img;
}
