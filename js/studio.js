import { canvas, pivot, poses, specs, tiles } from "./systems/art.js";
import { assetPath, decodePNG, inspect } from "./systems/pack.js";
import { sheetIndex } from "./systems/gait.js";
import { $ } from "./ui.js";

// Guides are a separate, disposable layer. They never enter the texture cache.
export function template(key, colliders) {
  const img = canvas(...specs[key]),
    ctx = img.getContext("2d");
  ctx.strokeStyle = "#21766b99";
  ctx.lineWidth = 1;
  const p = poses[key];
  if (p) {
    for (let y = 0; y < img.height; y += 64)
      for (let x = 0; x < img.width; x += 32) {
        ctx.strokeRect(x + 0.5, y + 0.5, 31, 63);
        ctx.fillStyle = "#1584ba55";
        ctx.fillRect(x + 16, y + 1, 1, 62);
        ctx.fillStyle = "#e9693999";
        ctx.fillRect(x + 1, y + 60, 30, 1);
      }
  } else {
    ctx.strokeRect(0.5, 0.5, img.width - 1, img.height - 1);
    if (!tiles.includes(key)) {
      let [x, y] = pivot(key);
      ctx.fillStyle = "#18938555";
      for (const [dx, dy, w, h] of colliders[key] || [])
        ctx.fillRect(Math.round(x + dx - w / 2), Math.round(y + dy - h / 2), w, h);
      ctx.fillStyle = "#ea572c";
      ctx.fillRect(x - 3, Math.min(y, img.height - 1), 7, 1);
      ctx.fillRect(x, y - 3, 1, 7);
    }
  }
  return img;
}

export function download(img, name) {
  const a = document.createElement("a");
  a.download = name + ".png";
  a.href = img.toDataURL("image/png");
  a.click();
}

export function initStudio(ui, pack, colliders) {
  const list = $("asset-key"),
    dialog = $("studio"),
    trial = $("trial"),
    sample = $("sample");
  const groups = ["Karakter", "Lantai dan bangunan", "Furnitur dan tangga"].map((label) => {
    const group = document.createElement("optgroup");
    group.label = label;
    list.append(group);
    return group;
  });
  for (const k of Object.keys(pack.art)) {
    const label = poses[k]?.name || k.replaceAll("_", " ").replaceAll("-", " ");
    groups[poses[k] ? 0 : tiles.includes(k) ? 1 : 2].append(new Option(label, k));
  }
  let key,
    meta,
    sheet,
    timer,
    frame,
    row,
    version = 0;
  const say = (text, warn = false) => {
    $("report").textContent = text;
    $("report").classList.toggle("warn", warn);
  };
  function show() {
    const ctx = sample.getContext("2d"),
      w = sample.width,
      h = sample.height;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sheet, frame * w, row * h, w, h, 0, 0, w, h);
    if (meta && $("baseline").checked) {
      ctx.fillStyle = "#df642e";
      for (let x = 0; x < 32; x += 2) ctx.fillRect(x, 60, 1, 1);
    }
  }
  function direction(i) {
    frame = 0;
    row = i;
    for (const btn of $("directions").children)
      btn.setAttribute("aria-pressed", String(+btn.dataset.row === row));
    show();
  }
  function select() {
    version++;
    clearInterval(timer);
    key = list.value;
    meta = poses[key];
    sheet = pack.art[key];
    const [w, h] = specs[key];
    sample.width = meta ? 32 : w;
    sample.height = meta ? 64 : h;
    sample.style.width = sample.width * 4 + "px";
    $("file").value = "";
    trial.disabled = true;
    $("directions").hidden = !meta || meta.rows === 1;
    $("show-guide").hidden = !meta;
    $("dimensions").textContent = w + " × " + h + " px · PNG";
    $("layout").textContent = meta
      ? meta.cols + " kolom × " + meta.rows + " baris · 32 × 64 px per frame"
      : tiles.includes(key)
        ? ["semak", "permadani"].includes(key)
          ? "Dekorasi lantai 1"
          : "Tile berulang tanpa celah"
        : "Titik acuan (x, y) = " + pivot(key).join(", ");
    $("path").textContent = "assets/" + (pack.paths?.[key]?.[0] || assetPath(key));
    say(
      pack.warnings.length
        ? pack.warnings.join(" ")
        : pack.supplied.has(key)
          ? "Aset aktif."
          : "Contoh sementara. Pilih PNG Anda untuk diperiksa.",
      !!pack.warnings.length,
    );
    direction(0);
    if (meta?.cols > 1) {
      const start = performance.now();
      timer = setInterval(() => {
        const i = sheetIndex(key, performance.now() - start);
        if (i !== frame) {
          frame = i;
          show();
        }
      }, 32);
    }
  }
  for (const btn of $("directions").children) btn.onclick = () => direction(+btn.dataset.row);
  $("baseline").oninput = show;
  list.onchange = select;
  $("file").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ticket = ++version;
    trial.disabled = true;
    try {
      const next = await decodePNG(file, key);
      if (ticket !== version) return;
      const warnings = inspect(next, key);
      sheet = next;
      direction(0);
      say(warnings.join(" ") || "Ukuran sesuai. Periksa tampilan dan arah gerak.", !!warnings.length);
      trial.disabled = warnings.some((w) => w.includes("kosong") || w.includes("tanpa area"));
    } catch (error) {
      if (ticket !== version) return;
      sheet = pack.art[key];
      show();
      say(error.name === "Error" ? error.message : "PNG rusak atau gagal dibaca.", true);
    }
  };
  trial.onclick = () => {
    if (!ui.map) return;
    ui.bus.emit("asset:preview", { key, sheet });
    dialog.close();
    ui.toast("Pratinjau aktif sampai halaman dimuat ulang.");
  };
  $("template").onclick = () => download(template(key, colliders), "pola-" + key);
  $("example").onclick = () => download(pack.art[key], key);
  $("studio-open").onclick = () => {
    dialog.showModal();
    select();
  };
  dialog.onclose = () => {
    clearInterval(timer);
    version++;
    sheet = null;
  };
}
