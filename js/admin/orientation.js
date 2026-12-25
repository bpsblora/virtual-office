export const catalog = {
  tanaman: "Tanaman",
  sofa: "Sofa",
  "meja-kopi": "Meja kopi",
  lemari: "Lemari",
  rak_dokumen: "Rak dokumen",
  rak_meja_kecil: "Rak kecil",
  server: "Server",
  kursi_E: "Kursi",
  meja_kosong_y: "Meja panjang",
  meja_kecil_E: "Meja komputer",
  kamar_mandi: "Toilet",
};
export const cabinets = ["lemari", "rak_dokumen", "rak_meja_kecil", "server", "sofa"];
export function turns(key) {
  if (["tanaman", "kamar_mandi"].includes(key)) return 1;
  if (key === "meja-kopi" || key === "meja_kosong_y") return 2;
  return 4;
}
export function rotatedKey(key, turn) {
  if (!turn) return key;
  if (key.startsWith("kubikel")) {
    const order = "0231";
    return key.slice(0, -1) + order[(order.indexOf(key.at(-1)) + turn) % 4];
  }
  if (/_[NESW]$/.test(key)) {
    const order = "NESW";
    return key.slice(0, -1) + order[(order.indexOf(key.at(-1)) + turn) % 4];
  }
  if (key === "meja_kosong_y") return "meja_kosong_x";
  return key + "-r" + turn;
}
export function orientDesk(key, dx, dy, turn) {
  const image = rotatedKey(key, turn);
  // Cubicles in the map have standard chair anchors for each L-shaped layout.
  if (turn && key.startsWith("kubikel")) {
    const n = Number(image.at(-1));
    dx = (n < 2 ? 1 : -1) * Math.abs(dx);
    dy = (n === 0 || n === 3 ? 1 : -1) * Math.abs(dy);
  } else for (let i = 0; i < turn; i++) [dx, dy] = [-dy, dx];
  return { image, dx, dy };
}
export function extendColliders(boxes) {
  for (const key of [...cabinets, "meja-kopi"]) {
    for (let turn = 1; turn < turns(key); turn++) {
      boxes[rotatedKey(key, turn)] = boxes[key].map(([x, y, w, h]) => {
        for (let i = 0; i < turn; i++) [x, y, w, h] = [-y, x, h, w];
        return [x, y, w, h];
      });
    }
  }
}
