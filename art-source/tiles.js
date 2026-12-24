import { brush, ink, dark, wood, honey, light, cream, mint } from "./pixels.js";
export function drawTile(key) {
  const { c, ctx, r, box, diamond, w, h } = brush(key);
  const carpet = {
    "karpet-biru": ["#91baca", "#accfd5", "#80a9bd"],
    "karpet-ungu": ["#b5afc9", "#c7bfd5", "#a49eb8"],
    "karpet-hijau": ["#93c4ae", "#abd2ba", "#7eb69f"],
    "karpet-merah": ["#dcab99", "#eec1a9", "#cd998d"],
  }[key];
  if (carpet) {
    r(0, 0, 32, 32, carpet[0]);
    for (let x = 0; x < 32; x += 4)
      for (let y = 0; y < 32; y += 4) {
        const left = (x + y) % 8 === 0;
        r(x + (left ? 1 : 2), y, 1, 2, carpet[1]);
        r(x + (left ? 2 : 1), y + 2, 1, 2, carpet[2]);
      }
    r(0, 0, 32, 1, "#4c414523");
    r(0, 1, 32, 1, "#fffaa327");
  } else if (key === "parket") {
    r(0, 0, 32, 32, "#edc493");
    r(0, 16, 32, 16, "#e9be8c");
    for (let j = 0; j < 32; j += 16) {
      r(0, j, 32, 1, "#cb986d");
      r(0, j + 1, 32, 1, "#ffdb9e");
      r(0, j + 15, 32, 1, "#dfae7e");
      r(j + 1, j + 2, 8, 1, "#edbf88");
      r(3, j + 10, 12, 1, "#e7b47e");
      r(17, j + 7, 7, 1, "#ffe0a358");
    }
  } else if (key === "ubin") {
    r(0, 0, w, h, "#eaddbc");
    r(0, 0, w, 1, "#ac9e92");
    r(0, 0, 1, h, "#ac9e92");
    r(1, 1, 31, 1, "#fff6d7");
    r(1, 1, 1, 31, "#fff6d7");
    for (const x of [0, 32])
      for (const y of [0, 32]) {
        diamond(x, y, 4, "#fff4ce");
        diamond(x, y, 3, "#96bbb0");
      }
  } else if (key === "rumput") {
    r(0, 0, w, h, "#83bc70");
    for (const [x, y] of [
      [2, 22],
      [14, 9],
      [25, 27],
    ]) {
      r(x, y, 4, 1, "#6da561");
      r(x + 1, y - 2, 1, 2, "#6da561");
      r(x + 3, y - 1, 2, 1, "#b2d46f");
    }
  } else if (key === "semak") {
    ctx.scale(2, 2);
    for (const [x, y, n] of [
      [7, 19, 6],
      [22, 18, 7],
      [14, 15, 9],
      [7, 12, 5],
      [23, 11, 6],
      [15, 9, 6],
    ]) {
      for (const [t, col] of [
        [4, "#2d6355"],
        [2, "#3b8955"],
        [0, "#68ac56"],
      ]) {
        r(x - n, y + t - n + 3, n * 2, 2 * n - 5, col);
        r(x - n + 3, y + t - n, n * 2 - 6, 2 * n, col);
        r(x - n + 1, y + t - n + 1, n * 2 - 2, 2 * n - 2, col);
      }
      r(x - 3, y - n, 4, 2, "#a7cf66");
      r(x - 4, y - n + 2, 2, 1, "#d1dd75");
      r(x + 2, y - 2, 2, 1, "#94c95b");
    }
    for (const [x, y] of [
      [6, 15],
      [20, 7],
      [23, 18],
    ]) {
      diamond(x, y, 1, "#fff6cc");
      r(x, y, 1, 1, "#e78450");
    }
  } else if (key === "jalan-masuk") {
    r(0, 0, w, h, "#938473");
    box(0, 0, w - 1, h - 1, "#d8c3a1", "#b19984");
    r(3, 1, w - 7, 2, "#f5e6c1");
    r(1, 3, 2, h - 8, "#ead9b6");
    r(2, h - 4, w - 6, 2, "#c4ac8d");
    r(7, 9, 8, 2, "#ead5b1");
    r(w - 13, h - 9, 5, 2, "#cbb595");
  } else if (key === "permadani") {
    ctx.scale(2, 2);
    const red = "#b95545",
      coral = "#dc7951",
      gold = "#ffd182";
    for (let i = 3; i < 142; i += 3) {
      r(i, 1, 2, 110, cream);
      r(i, 3, 2, 106, light);
    }
    for (const [j, col] of [
      [0, "#803f43"],
      [1, gold],
      [3, red],
      [9, gold],
      [10, red],
      [12, coral],
    ]) {
      r(1 + j, 4 + j, 142 - 2 * j, 104 - 2 * j, col);
    }
    for (const y of [10, 101])
      for (let x = 8; x < 141; x += 8) {
        diamond(x, y, 2, gold);
        diamond(x, y, 1, red);
      }
    for (const x of [7, 136])
      for (let y = 16; y <= 96; y += 8) {
        diamond(x, y, 2, gold);
        diamond(x, y, 1, red);
      }
    for (let y = 23; y < 95; y += 16)
      for (let x = 22; x < 134; x += 16) {
        diamond(x, y, 5, "#e88a57");
        diamond(x, y, 3, red);
        diamond(x, y, 2, coral);
        r(x, y, 1, 1, gold);
      }
  } else if (key.startsWith("pintu")) {
    if (w === 20) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
    }
    r(0, 0, 32, 20, dark);
    r(0, 2, 32, 16, honey);
    r(0, 3, 32, 2, light);
    r(0, 15, 32, 2, wood);
    r(0, 8, 32, 4, "#9c694e");
    r(0, 8, 32, 2, "#f2b365");
    for (const x of [6, 23]) r(x, 13, 2, 2, dark);
  } else if (key === "jendela-utara") {
    r(0, 0, w, h, dark);
    r(1, 2, 62, 47, cream);
    r(4, 5, 56, 39, "#6096a5");
    r(6, 9, 52, 33, "#abd7df");
    for (let i = 0; i < 8; i++) {
      r(7 + 4 * i, 36 - i * 4, 10, 4, "#e0f4e5");
      r(22 + 4 * i, 36 - i * 4, 4, 4, "#c8e9e7");
    }
    r(30, 4, 5, 40, "#6a949b");
    r(30, 4, 3, 40, cream);
    r(2, 13, 60, 4, cream);
    r(0, 44, w, 7, honey);
    r(0, 44, w, 3, cream);
    r(0, 49, w, 2, wood);
  } else if (key.startsWith("jendela")) {
    if (w === 14) {
      ctx.translate(w, 0);
      ctx.rotate(Math.PI / 2);
    }
    r(0, 0, 64, 14, "#5a6270");
    r(0, 2, 64, 10, "#79b2c4");
    r(0, 4, 64, 7, "#b5e0e4");
    for (let i = 0; i < 4; i++) r(16 + i * 3, 9 - i * 2, 12, 2, "#e4f9ea");
    r(1, 1, 4, 12, cream);
    r(5, 1, 2, 12, "#668b93");
  } else if (key === "dinding-tegak") {
    r(0, 0, w, h, dark);
    r(2, 0, 14, h, wood);
    r(4, 0, 9, h, honey);
    r(4, 0, 3, h, light);
    r(14, 0, 2, h, "#8e5c4a");
  } else {
    r(0, 0, w, h, dark);
    r(0, 2, w, h - 5, "#e5b587");
    r(0, 14, w, h - 26, "#ffedc4");
    r(0, 14, w, 4, "#ebcc9c");
    r(0, 2, w, 10, wood);
    r(0, 2, w, 3, light);
    r(0, 5, w, 4, honey);
    r(0, h - 13, w, 11, wood);
    r(0, h - 13, w, 2, light);
    r(0, h - 11, w, 4, honey);
    if (h > 50) {
      r(0, h - 30, w, 17, "#d99a68");
      r(0, h - 32, w, 3, wood);
      r(0, h - 32, w, 1, light);
      r(3, h - 27, 26, 12, "#bb8059");
      r(5, h - 25, 23, 10, "#e4ac79");
    }
  }
  return c;
}
