import { previewSeat } from "./systems/seats.js";
import { getJSON } from "./systems/pack.js";
import { pivot } from "./systems/art.js";
import { newGait, feet, rows, SPEED, STRIDE, AVATAR_SCALE, restFrame } from "./systems/gait.js";
import { legs, beltY } from "./systems/legs.js";
const article = document.querySelector("article");
function zoom(s) {
  article.dataset.scale = s;
  article.style.setProperty("--zoom", s);
  for (const btn of document.querySelectorAll("button[data-scale]"))
    btn.setAttribute("aria-pressed", String(btn.dataset.scale === s));
}
for (const btn of document.querySelectorAll("button[data-scale]"))
  btn.onclick = () => zoom(btn.dataset.scale);
zoom(innerWidth < 750 ? "3" : "4");
for (const [id, name] of [
  ["line", "guides"],
  ["night", "dark"],
]) {
  const input = document.getElementById(id);
  input.onchange = () => article.classList.toggle(name, input.checked);
  input.onchange();
}
async function build() {
  const config = await getJSON("./assets/pack.json");
  const { portraits, office } = config,
    items = [];
  const models = [
    ["pria", "Pria", "Kemeja dan celana", "#f1e8d5"],
    ["wanita", "Wanita", "Rambut panjang dan rok", "#f8e7dc"],
    ["hijab", "Wanita berhijab", "Lengan panjang dan rok", "#dfede3"],
  ];
  const directions = ["Depan", "Kiri", "Kanan", "Belakang"];
  const people = [];
  for (const [key, title, outfit, bg] of models) {
    const card = document.createElement("section");
    card.className = "model";
    card.style.setProperty("--bg", bg);
    card.innerHTML =
      '<div class="info"><h2>' +
      title +
      "</h2><p>" +
      outfit +
      '</p><a class="start" href="./?demo&amp;karakter=' +
      key +
      '">Coba di kantor ↗</a></div><div class="views"></div>';
    for (const [i, path] of portraits[key].entries()) {
      const a = document.createElement("a");
      a.href = "./assets/" + path;
      a.download = key + "-" + directions[i].toLowerCase() + ".png";
      const img = new Image();
      img.alt = title + " tampak " + directions[i].toLowerCase();
      img.src = a.href;
      const span = document.createElement("span");
      const cell = document.createElement("canvas");
      cell.width = 48;
      cell.height = 88;
      const ctx = cell.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.translate(8, 4);
      cell.setAttribute("aria-label", img.alt);
      span.append(cell);
      items.push({ key, row: i, still: img, ctx, a, direction: directions[i].toLowerCase() });
      a.append(span, directions[i]);
      card.lastElementChild.append(a);
      if (!i) people.push(img);
    }
    document.querySelector("#collection").append(card);
  }
  const ctx = document.querySelector("#room canvas").getContext("2d");
  const sprites = {};
  await Promise.all(
    [
      "parket",
      "rak_dokumen",
      "meja_N",
      "kursi_N",
      "kursi_S",
      "kursi_E",
      "kursi_W",
      "tanaman",
      "dinding-utara",
    ].map(async (k) => {
      const img = new Image();
      img.src = "./assets/" + office[k];
      await img.decode();
      sprites[k] = img;
    }),
  );
  await Promise.all(items.map((item) => item.still.decode()));
  await startPreview(config, items, sprites);
  ctx.fillStyle = ctx.createPattern(sprites.parket, "repeat");
  ctx.fillRect(0, 0, 490, 122);
  ctx.save();
  ctx.translate(0, -39);
  ctx.fillStyle = ctx.createPattern(sprites["dinding-utara"], "repeat");
  ctx.fillRect(0, 0, 490, 84);
  ctx.restore();
  for (const [k, x, y] of [
    ["rak_dokumen", 53, 87],
    ["meja_N", 354, 80],
    ["kursi_N", 410, 84],
    ["tanaman", 460, 92],
  ]) {
    const [dx, dy] = pivot(k);
    ctx.drawImage(sprites[k], x - dx, y - dy);
  }
  people.forEach((img, i) => {
    const x = 134 + i * 66;
    ctx.fillStyle = "#492e442e";
    ctx.fillRect(x - 14, 94, 28, 4);
    ctx.fillRect(x - 10, 92, 20, 8);
    ctx.drawImage(img, x - 16 * AVATAR_SCALE, 96 - 60 * AVATAR_SCALE, 32 * AVATAR_SCALE, 64 * AVATAR_SCALE);
  });
}
async function startPreview(config, items, chairs) {
  const sheets = {};
  await Promise.all(
    ["pria", "wanita", "hijab"].map(async (key) => {
      const parts = config.variants[key] || config.character;
      sheets[key] = {};
      await Promise.all(
        ["idle", "walk", "run", "sit"].map(async (mode) => {
          const img = new Image();
          img.src = "./assets/" + parts[mode][0];
          await img.decode();
          sheets[key][mode] = img;
        }),
      );
    }),
  );
  const pause = document.querySelector("#pause"),
    slow = document.querySelector("#slow"),
    track = document.querySelector("#track");
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let clock = 0,
    last = 0,
    mode,
    raf = 0;
  const redraw = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(render);
  };
  const controls = () => {
    pause.textContent = playing ? "Jeda" : "Putar";
    pause.disabled = slow.disabled = mode === "stand";
    track.disabled = !SPEED[mode];
  };
  const buttons = document.querySelectorAll("[data-mode]");
  function select(name) {
    mode = name;
    clock = 0;
    last = 0;
    for (const btn of buttons) btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    const text = SPEED[mode]
      ? SPEED[mode] + " px/detik · " + STRIDE[mode] * AVATAR_SCALE + " px per siklus. "
      : "";
    document.querySelector("#motion-info").textContent =
      text +
      (mode === "stand"
        ? "Pilih pose untuk mengunduh PNG."
        : "Pilih gambar untuk mengunduh lembar animasi empat arah.");
    for (const item of items) {
      const img = mode === "stand" ? item.still : sheets[item.key][mode];
      item.a.href = img.src;
      item.a.download = item.key + "-" + (mode === "stand" ? item.direction : mode) + ".png";
      item.g = newGait();
      item.g.mode = mode;
      item.g.row = item.row;
      item.g.settle = 1;
      [item.g.x, item.g.y] = rows[item.row];
    }
    controls();
    redraw();
  }
  function render(now) {
    raf = 0;
    if (playing && last) clock += Math.min(64, now - last) * (slow.checked ? 0.35 : 1);
    last = now;
    const distance = ((SPEED[mode] || 0) * clock) / (1000 * AVATAR_SCALE);
    for (const { ctx: c, key, still, row, g } of items) {
      const x = g.x * distance,
        y = g.y * distance;
      c.clearRect(-8, -4, 48, 88);
      if (track.checked && SPEED[mode]) {
        c.fillStyle = "#79988c55";
        for (let i = -1; i < 5; i++)
          for (let j = -1; j < 4; j++) {
            c.fillRect(j * 16 - (Math.round(x) % 16), 41 + i * 10 - (Math.round(y) % 10), 5, 1);
          }
      }
      c.fillStyle = "#26192b30";
      c.fillRect(4, mode === "sit" ? 67 : 59, 24, 3);
      if (mode === "stand") {
        c.drawImage(still, 0, 0);
        continue;
      }
      const sheet = sheets[key][mode];
      if (mode === "sit") previewSeat(c, chairs, row, 16, 60);
      if (SPEED[mode]) {
        g.phase = (distance / STRIDE[mode]) % 1;
        const index = Math.round(g.phase * 8) % 8;
        feet(g, x, y);
        legs(c, key, g, index);
        const h = beltY(mode, index) + 1;
        c.drawImage(sheet, index * 32, row * 64, 32, h, 0, 0, 32, h);
      } else
        c.drawImage(sheet, restFrame(mode, clock) * 32, row * 64, 32, 64, 0, mode === "sit" ? 9 : 0, 32, 64);
      if (mode === "sit") previewSeat(c, chairs, row, 16, 60, true);
    }
    if (playing && mode !== "stand") redraw();
  }
  for (const b of buttons) b.onclick = () => select(b.dataset.mode);
  pause.onclick = () => {
    playing = !playing;
    last = 0;
    controls();
    redraw();
  };
  track.onchange = redraw;
  document.addEventListener("visibilitychange", () => {
    last = 0;
    redraw();
  });
  const requested = new URLSearchParams(location.search).get("gerak");
  select(Array.from(buttons).some((b) => b.dataset.mode === requested) ? requested : "walk");
}
build().catch(
  () =>
    (document.querySelector("#message").textContent = "Gambar tidak dapat dimuat. Periksa assets/pack.json."),
);
