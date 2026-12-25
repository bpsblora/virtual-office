import { specs, poses, tiles, artwork, canvas } from "./art.js";

export function assetPath(key) {
  if (poses[key]) return "characters/base/" + key + ".png";
  return (tiles.includes(key) ? "tilesets/" : "furniture/") + key + ".png";
}

export async function getJSON(path) {
  const response = await fetch(path, { cache: "no-cache" });
  if (!response.ok) throw new Error("Gagal memuat " + path);
  return response.json();
}

// Validate the PNG header before decoding. The studio never sends files to a server.
export async function decodePNG(file, key) {
  const [width, height] = specs[key];
  const bytes = new Uint8Array(await file.slice(0, 24).arrayBuffer());
  if (bytes.length < 24 || ![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => v === bytes[i]))
    throw Error("Berkas harus berformat PNG.");
  const header = new DataView(bytes.buffer);
  const w = header.getUint32(16),
    h = header.getUint32(20);
  if (w !== width || h !== height) throw Error(`Ukuran ${w} × ${h} px. Diperlukan ${width} × ${height} px.`);
  const sheet = document.createElement("canvas");
  sheet.width = w;
  sheet.height = h;
  const image = await createImageBitmap(file);
  sheet.getContext("2d", { willReadFrequently: true }).drawImage(image, 0, 0);
  image.close();
  return sheet;
}

export function inspect(sheet, key) {
  const meta = poses[key],
    warnings = [];
  if (!meta) {
    const data = sheet.getContext("2d").getImageData(0, 0, sheet.width, sheet.height).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] >= 16) return warnings;
    return ["PNG kosong."];
  }
  const rgba = sheet.getContext("2d").getImageData(0, 0, sheet.width, sheet.height).data;
  let empty = 0,
    border = 0,
    baseline = 0,
    opaque = 0;
  for (let i = 0; i < meta.cols * meta.rows; i++) {
    const start = (i % meta.cols) * 32 + Math.floor(i / meta.cols) * 64 * sheet.width;
    let foot = -1,
      touches = false,
      transparent = false;
    for (let n = 0; n < 2048; n++) {
      const index = start + Math.floor(n / 32) * sheet.width + (n % 32);
      if (rgba[4 * index + 3] < 16) {
        transparent = true;
        continue;
      }
      foot = Math.floor(n / 32);
      if (!foot || foot === 63 || n % 32 === 0 || n % 32 === 31) touches = true;
    }
    if (foot < 0) empty++;
    if (!transparent) opaque++;
    if (touches) border++;
    if (foot >= 0 && key !== "sit" && (foot > 61 || foot < (key === "run" ? 51 : key === "walk" ? 54 : 57)))
      baseline++;
  }
  if (empty) warnings.push(empty + " frame kosong.");
  if (opaque) warnings.push(opaque + " frame tanpa area transparan.");
  if (border) warnings.push(border + " frame menyentuh tepi.");
  if (baseline) warnings.push(baseline + " frame jauh dari garis kaki. Cek jika ini karakter utuh.");
  return warnings;
}

export function assetKeys(plans) {
  const keys = new Set([...Object.keys(poses), ...tiles, "tangga-1", "tangga-2"]);
  for (const map of plans) for (const item of map.furniture) keys.add(item.key);
  return keys;
}

export async function loadPack(pack, colliders, plans) {
  const art = {},
    warnings = [];
  const keys = assetKeys(plans);
  for (const key of keys) art[key] = null;
  const supplied = new Set();
  const parts = { ...pack.character, ...pack.office };
  await Promise.all(
    Object.entries(parts).map(async ([key, src]) => {
      if (!Object.hasOwn(specs, key)) {
        warnings.push("Kunci tidak dikenal: " + key);
        return;
      }
      const paths = Array.isArray(src) ? src : [src];
      if (!paths.length) return;
      try {
        let sheet = paths.length > 1 ? canvas(...specs[key]) : null;
        for (const path of paths) {
          if (typeof path !== "string" || !/^([a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_-]+\.png$/.test(path))
            throw Error("Periksa jalur PNG di pack.json");
          const response = await fetch("./assets/" + path);
          if (!response.ok) throw Error(path + " tidak ditemukan.");
          const part = await decodePNG(await response.blob(), key);
          if (sheet) sheet.getContext("2d").drawImage(part, 0, 0);
          else sheet = part;
        }
        const issues = inspect(sheet, key);
        if (issues.some((w) => w.includes("kosong") || w.includes("tanpa area")))
          throw Error(issues.join(" "));
        if (issues.length) warnings.push(key + " · " + issues.join(" "));
        art[key] = sheet;
        supplied.add(key);
      } catch (error) {
        warnings.push(key + " · " + error.message);
      }
    }),
  );
  for (const key of keys) art[key] ??= artwork(key, colliders);
  return { art, warnings, supplied };
}

// Independent stills for the three other directions. Keep existing animation sheets intact.
export async function loadPortrait(config, name, pack) {
  if (!Object.hasOwn(config.portraits || {}, name) || pack.supplied.has("idle")) return;
  const paths = config.portraits[name];
  try {
    const views = await Promise.all(
      paths.map(async (path) => {
        if (!/^characters\/review\/[a-z0-9_-]+\.png$/.test(path)) throw Error("Jalur PNG tidak sesuai");
        const response = await fetch("./assets/" + path);
        if (!response.ok) throw Error(path);
        const view = await decodePNG(await response.blob(), "stand");
        if (inspect(view, "stand").length) throw Error(path);
        return view;
      }),
    );
    if (views.length !== 4) throw Error("Perlu empat arah");
    if (name !== "pria") pack.art.stand = views[0];
    pack.supplied.add("stand");
    pack.views = views;
  } catch (e) {
    pack.warnings.push("Pose " + name + " · " + e.message);
  }
}
