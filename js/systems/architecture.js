// Repeated strips fit existing wall and door segments without stretching the pixels.
export const strips = {
  "dinding-utara": [32, 84],
  "dinding-dalam": [32, 44],
  "dinding-selatan": [32, 32],
  "dinding-tegak": [18, 32],
  "jendela-utara": [64, 52],
  "jendela-datar": [64, 14],
  "jendela-tegak": [14, 64],
  "pintu-datar": [32, 20],
  "pintu-tegak": [20, 32],
  "jalan-masuk": [48, 38],
  semak: [64, 64],
  permadani: [288, 224],
};
export function sampleStrip(key, c, r) {
  const w = c.width,
    h = c.height,
    ink = "#655656",
    wood = "#b38668";
  if (key === "semak") {
    r(6, 39, 54, 20, "#30564548");
    for (const [u, v, col] of [
      [0, 0, "#387e5c"],
      [4, -10, "#51a065"],
      [8, -15, "#76b75d"],
    ]) {
      r(4 + u, 21 + v, 56 - 2 * u, 26, col);
      r(10 + u, 16 + v, 44 - 2 * u, 36, col);
    }
    for (let i = 0; i < 15; i++)
      r(12 + ((i * 13) % 39) + (i % 5) * 2, 7 + ((i * 17) % 26), 5, 4, i % 3 ? "#99d26b" : "#4da261");
  } else if (key === "permadani") {
    r(3, 6, 282, 210, "#b37155");
    r(8, 11, 272, 200, "#ee9868");
    r(17, 20, 254, 182, "#ffe2a9");
    r(21, 24, 246, 174, "#df875d");
    for (let i = 0; i < 23; i++) {
      r(13 + 11 * i, 2, 5, 6, "#ffdeb0");
      r(13 + 11 * i, 214, 5, 6, "#ffdeb0");
    }
  } else if (key === "jalan-masuk") {
    r(0, 0, w, h, "#8e9574");
    r(1, 1, 46, 36, "#f4e1c5");
    r(1, 3, 46, 33, "#d8c4aa");
  } else if (key === "pintu-tegak") {
    r(0, 0, w, h, "#ae784f");
    r(3, 0, 14, h, "#e5be88");
  } else if (key === "pintu-datar") {
    r(0, 0, w, h, "#aa7752");
    r(0, 2, w, 14, "#ecc28b");
  } else if (key === "jendela-utara") {
    r(0, 0, w, h, ink);
    r(2, 3, 60, 46, "#fcf3ce");
    r(4, 6, 56, 38, "#81bace");
    r(4, 12, 56, 32, "#b5e2eb");
    for (let j = 0; j < 6; j++) r(9 + 5 * j, 36 - j * 5, 8, 5, "#e5fbff");
    r(0, 46, w, 4, "#c19065");
    r(0, 46, w, 2, "#fff5d7");
  } else if (key === "jendela-tegak") {
    r(0, 0, w, h, "#6389a1");
    r(3, 2, 8, 60, "#baebf2");
    r(1, 0, 12, 4, "#fff6db");
  } else if (key === "jendela-datar") {
    r(0, 0, w, h, "#5f8ba3");
    r(2, 3, 60, 8, "#c2e7ee");
    r(0, 1, 4, 12, "#fff5db");
  } else if (key === "dinding-tegak") {
    r(0, 0, w, h, ink);
    r(2, 0, 14, h, "#b28564");
    r(4, 0, 4, h, "#ffcf91");
    r(13, 0, 3, h, "#88604c");
  } else {
    r(0, 0, w, h, ink);
    r(0, 12, w, h - 15, "#eac694");
    r(0, 16, w, h - 24, "#fff1cd");
    r(0, h - 13, w, 10, "#c0885e");
    r(0, h - 14, w, 3, "#f9c685");
    r(0, 2, w, 10, wood);
    r(0, 2, w, 3, "#f0be81");
  }
  return c;
}
