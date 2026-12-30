import { previewSeat } from "../systems/seats.js";
import {
  PAL,
  FIGURES,
  styleFor,
  UNIFORMS,
  uniform,
  hex,
  identify,
  normalizeAvatar,
  statuses,
  noteFor,
} from "./model.js";
import { today } from "../network/office.js";
import { prepare } from "./fabric.js";
import { makeSheet } from "../../art-source/motion.js";
import { sheetIndex } from "../systems/gait.js";
import { appearanceKey } from "./avatar-config.js";
const $ = (id) => document.getElementById(id);
const TABS = [
  ["person", "Karakter"],
  ["hair", "Rambut & Hijab"],
  ["uniform", "Seragam"],
  ["clothes", "Pakaian"],
  ["glasses", "Aksesori"],
  ["activity", "Aktivitas"],
];
const ICONS = {
  person: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z",
  hair: "M5 20H2l2-10a8 8 0 0 1 16 0l2 10h-3M14 5c-1 4-5 6-8 6v2a6 7 0 0 0 12 0v-2c-2-1-4-3-4-6Z",
  uniform: "M8 3h8l5 3v15H3V6ZM8 3l4 5-4 2-2-6m10-1-4 5 4 2 2-6m-6 4v13m3-8h3",
  clothes: "M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6Z",
  glasses:
    "M2 13l2-7 2-1m16 8-2-7-2-1M2 14a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm12 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0Zm-4-1q2-2 4 0",
  activity: "M21 11a9 9 0 0 1-12 8l-6 2 1.6-5A9 9 0 1 1 21 11ZM8 10h8m-8 4h5",
  spin: "M3 12a9 5 0 1 1 5 4.5M3 12l3-3m-3 3 3 3M12 3v18",
  shuffle: "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  check: "m5 12 4 4L19 6",
  man: "M15 14a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM13 10l7-7m-6 0h6v6",
  woman: "M18 9A6 6 0 1 1 6 9a6 6 0 0 1 12 0Zm-6 6v7m-4-3h8",
  oval: "M20 12a8 10 0 1 1-16 0 8 10 0 0 1 16 0Z",
  round: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  slim: "M19 10c0 6-4 12-7 12S5 16 5 10a7 8 0 0 1 14 0Z",
  smile: "M4 8v2m16-2v2M7 14q5 6 10 0",
  calm: "M4 8v2m16-2v2M8 16h8",
  happy: "M2 10q2-5 5 0m10 0q2-5 5 0M6 14h12a6 5 0 0 1-12 0Z",
  cap: "M3 15v-3a8 8 0 1 1 16 0v3m-16 0h16l3 4H10Zm8-11c-3 4-3 6-3 11",
  cord: "M5 4h14l-7 13Zm7 13v4m-2 0h4",
  card: "M3 6h18v14H3Zm7-3h4v5h-4ZM6 12h4v4H6Zm7 1h5m-5 3h3",
  watch: "M19 12A7 7 0 1 1 5 12a7 7 0 0 1 14 0ZM8 6l1-4h6l1 4m0 12-1 4H9l-1-4m4-9v3l2 2",
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const path = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}
function element(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function button(label, cls, action, glyph) {
  const b = element("button", cls, label);
  b.type = "button";
  if (glyph) b.prepend(icon(glyph));
  b.onclick = action;
  return b;
}

function thumbnail(config) {
  const look = prepare(config);
  const art = makeSheet(look.kind, "idle", look, 0, true);
  art.setAttribute("aria-hidden", "true");
  return art;
}

function createPreview(ui, dialog) {
  const canvas = $("pv"),
    ctx = canvas.getContext("2d");
  const dirs = [0, 2, 3, 1];
  let rotation;
  let angle = 0,
    mode = "idle",
    config,
    sheet,
    timer,
    last;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function paint() {
    if (!dialog.open || document.hidden) return;
    const index = reduce.matches ? 0 : sheetIndex(mode, performance.now());
    if (index === last) return;
    last = index;
    const sitting = mode === "sit";
    ctx.clearRect(0, 0, 48, 84);
    ctx.fillStyle = "#18463b30";
    ctx.beginPath();
    ctx.ellipse(24, sitting ? 74 : 66, 16, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (sitting) previewSeat(ctx, ui.pack.art, dirs[angle], 24, 63);
    ctx.drawImage(sheet, index * 32, 0, 32, 64, 8, sitting ? 12 : 6, 32, 64);
    if (sitting) previewSeat(ctx, ui.pack.art, dirs[angle], 24, 63, true);
  }
  function refresh() {
    const look = prepare(config);
    sheet = makeSheet(look.kind, mode, look, dirs[angle]);
    last = -1;
    paint();
    clearInterval(timer);
    if (!reduce.matches) timer = setInterval(paint, mode === "walk" || mode === "run" ? 32 : 80);
  }
  const spin = $("pf-spin");
  spin.prepend(icon("spin"));
  function stopSpin() {
    clearInterval(rotation);
    rotation = null;
    spin.setAttribute("aria-pressed", "false");
  }
  spin.onclick = () => {
    if (rotation) {
      stopSpin();
      return;
    }
    spin.setAttribute("aria-pressed", "true");
    rotation = setInterval(() => {
      if (document.hidden || !dialog.open) return;
      angle = (angle + 1) % 4;
      refresh();
    }, 1300);
  };
  $("pf-left").onclick = () => {
    stopSpin();
    angle = (angle + 3) % 4;
    refresh();
  };
  $("pf-right").onclick = () => {
    stopSpin();
    angle = (angle + 1) % 4;
    refresh();
  };
  for (const [label, pose] of [
    ["Diam", "idle"],
    ["Jalan", "walk"],
    ["Lari kecil", "run"],
    ["Duduk", "sit"],
  ]) {
    const b = button(label, "pf-choice", () => {
      mode = pose;
      for (const item of $("pp").children) item.setAttribute("aria-pressed", String(item === b));
      refresh();
    });
    b.dataset.pose = pose;
    b.setAttribute("aria-pressed", String(mode === pose));
    $("pp").append(b);
  }
  dialog.addEventListener("close", () => {
    if (!dialog.open) {
      stopSpin();
      clearInterval(timer);
      sheet = config = null;
    }
  });
  return {
    front() {
      stopSpin();
      angle = 0;
      mode = "idle";
      for (const b of $("pp").children) b.setAttribute("aria-pressed", String(b.dataset.pose === mode));
    },
    setConfig(c) {
      config = c;
      refresh();
    },
  };
}

export function initProfile(ui) {
  const office = ui.office;
  const dialog = $("mk"),
    tabs = $("tb"),
    panel = $("profile-panel"),
    options = $("kb");
  const activity = $("activity"),
    note = $("desk-note"),
    status = $("office-status");
  let draft,
    section,
    garment,
    desk,
    day,
    topOnly = false,
    original;
  const snapshot = () => JSON.stringify([appearanceKey("draft", draft), status.value, note.value]);
  function changes() {
    const dirty = snapshot() !== original;
    $("pf-reset").disabled = !dirty;
    info.classList.remove("error");
    info.textContent = dirty
      ? "Perubahan belum disimpan"
      : office.demo
        ? "Simulasi · Disimpan di browser ini"
        : "Profil akan disimpan ke akun pegawai";
  }
  const female = () => draft.characterType?.startsWith("female") ?? false;

  const preview = createPreview(ui, dialog);
  const identity = (woman = female()) => identify(draft, woman);
  function apply(patch) {
    Object.assign(draft, patch);
    if ("cut" in patch || "style" in patch) identity(draft.style === 3 || female());
    changes();
    preview?.setConfig(draft);
    render();
  }
  function group(title, cls = "pf-options") {
    const box = element("fieldset", "pf-group");
    box.append(element("legend", "", title));
    const list = element("div", cls);
    box.append(list);
    options.append(box);
    return list;
  }
  function choices(title, items, value, select, cls = "pf-options") {
    const list = group(title, cls);
    for (const [key, label, glyph] of items) {
      const b = button(label, "pf-choice", () => select(key), glyph);
      b.setAttribute("aria-pressed", String(value === key));
      list.append(b);
    }
  }
  function colors(title, key, palette) {
    const list = group(title, "pf-swatches");
    const custom = element("label", "pf-custom");
    const input = element("input");
    input.type = "color";
    input.value = hex(draft[key]);
    input.setAttribute("aria-label", title + " khusus");
    custom.title = "Pilih warna khusus";
    custom.append(input);
    function refresh() {
      for (const b of list.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b.dataset.color === hex(draft[key])));
      }
      custom.classList.toggle("selected", !palette.includes(draft[key]));
      custom.style.setProperty("--tone", hex(draft[key]));
    }
    function paint(value) {
      draft[key] = value;
      changes();
      input.value = hex(value);
      refresh();
      preview.setConfig(draft);
      if (key === "skin")
        for (const [i, b] of options.querySelectorAll(".pf-figure").entries()) {
          const [, woman, cut, hijab] = FIGURES[i],
            fig = { ...draft, cut, style: hijab ? 3 : styleFor(cut) };
          identify(fig, woman);
          b.firstChild.replaceWith(thumbnail(fig));
        }
    }
    for (const color of palette) {
      const b = button("", "pf-color", () => paint(color), "check");
      b.dataset.color = hex(color);
      b.style.backgroundColor = hex(color);
      b.title = title + " " + hex(color);
      b.setAttribute("aria-label", b.title);
      list.append(b);
    }
    input.oninput = () => paint(parseInt(input.value.slice(1), 16));
    list.append(custom);
    refresh();
  }
  function hint(text) {
    options.append(element("p", "pf-hint", text));
  }

  function character() {
    choices(
      "Jenis kelamin",
      [
        [false, "Pria", "man"],
        [true, "Wanita", "woman"],
      ],
      female(),
      (value) => {
        if (!value && draft.style === 3) draft.style = styleFor(draft.cut);
        identity(value);
        apply({});
      },
    );
    choices(
      "Bentuk wajah",
      [
        [0, "Oval", "oval"],
        [1, "Bulat", "round"],
        [2, "Tirus", "slim"],
      ],
      draft.face,
      (face) => apply({ face }),
    );
    colors("Warna kulit", "skin", PAL.skin);
    choices(
      "Ekspresi",
      [
        [0, "Senyum", "smile"],
        [1, "Tenang", "calm"],
        [2, "Ceria", "happy"],
      ],
      draft.mood,
      (mood) => apply({ mood }),
    );

    const quick = group("Pilih figur cepat", "pf-figures");
    for (const [label, woman, cut, hijab] of FIGURES) {
      const style = hijab ? 3 : styleFor(cut);
      const figure = { ...draft, cut, style };
      identify(figure, woman);
      const b = button(label, "pf-figure", () => apply({ cut, style, characterType: figure.characterType }));
      b.prepend(thumbnail(figure));
      b.setAttribute(
        "aria-pressed",
        String(female() === woman && draft.style === style && (hijab || draft.cut === cut)),
      );
      quick.append(b);
    }
    options.prepend(quick.parentElement);
  }
  function hair() {
    const covered = draft.style === 3;
    choices(
      "Tampilan kepala",
      [
        [false, "Rambut"],
        [true, "Hijab"],
      ],
      covered,
      (on) => {
        apply({ style: on ? 3 : styleFor(draft.cut) });
      },
    );
    if (covered) {
      choices(
        "Model hijab",
        [
          [0, "Ringkas"],
          [1, "Panjang"],
        ],
        draft.wrap,
        (wrap) => apply({ wrap }),
      );
      colors("Warna hijab", "wrapColor", PAL.hair);
    } else {
      choices(
        "Model rambut",
        [
          [0, "Pendek"],
          [1, "Berlapis"],
          [2, "Bob"],
          [3, "Panjang"],
        ],
        draft.cut,
        (cut) => apply({ cut, style: styleFor(cut) }),
      );
      colors("Warna rambut", "hair", PAL.hair);
    }
  }
  function uniforms() {
    choices(
      "Terapkan seragam",
      [
        [false, "Set lengkap"],
        [true, "Atasan saja"],
      ],
      topOnly,
      (value) => {
        topOnly = value;
        render();
      },
      "pf-pairs",
    );
    const grid = group(topOnly ? "Pilih atasan" : "Pilih set seragam", "pf-uniforms");
    for (const [id, name, detail, sleeve] of UNIFORMS) {
      const set = uniform(id, sleeve, topOnly);
      const b = button("", "pf-uniform", () => apply(set));
      const fabric = element("span", "pf-fabric");
      fabric.append(thumbnail({ ...draft, ...set }));
      const text = element(
        "span",
        "",
        topOnly && id === 3 ? "Putih polos" : topOnly && id === 4 ? "Hitam polos" : name,
      );
      text.append(
        element(
          "small",
          "",
          detail +
            (topOnly
              ? sleeve
                ? " · panjang"
                : " · pendek"
              : set.bottom === "long"
                ? " · celana"
                : " · sarung"),
        ),
      );
      b.append(fabric, text, icon("check"));
      b.setAttribute("aria-pressed", String(Object.keys(set).every((k) => draft[k] === set[k])));
      grid.append(b);
    }
    hint(
      topOnly
        ? "Bawahan, motif, dan warna pilihan Anda tetap dipakai."
        : "Set mengganti atasan, lengan dan bawahan. Sepatu dan aksesori tetap mengikuti pilihan Anda.",
    );
  }
  function clothes() {
    choices(
      "Bagian pakaian",
      [
        ["top", "Atasan"],
        ["bottom", "Bawahan"],
        ["feet", "Sepatu"],
      ],
      garment,
      (key) => {
        garment = key;
        render();
        panel.scrollTop = 0;
      },
      "pf-segment",
    );
    if (garment === "top") {
      const id = draft.outfit;
      choices(
        "Model atasan",
        [
          [-1, "Kemeja"],
          [8, "Kemeja rapi"],
          [1, "PDH"],
          [2, "Seragam"],
          [5, "Batik"],
          [6, "Kaos"],
          [7, "Hoodie"],
        ],
        [0, 3, 4].includes(id) ? -1 : id,
        (outfit) => apply({ outfit }),
        "pf-grid",
      );
      if (id === 7) hint("Hoodie selalu berlengan panjang.");
      else
        choices(
          "Panjang lengan",
          [
            [0, "Pendek"],
            [1, "Panjang"],
            [2, "Tanpa lengan"],
          ],
          draft.sleeve,
          (sleeve) => apply({ sleeve }),
        );
      colors("Warna atasan", "topColor", PAL.shirt);
    } else if (garment === "bottom") {
      choices(
        "Model bawahan",
        [
          ["long", "Celana panjang"],
          ["short", "Celana pendek"],
          ["skirt", "Rok"],
          ["sarong", "Sarung"],
        ],
        draft.bottom,
        (bottom) => apply({ bottom }),
        "pf-pairs",
      );
      if (draft.bottom === "sarong")
        choices(
          "Motif sarung",
          [
            [0, "Kotak-kotak"],
            [1, "Batik"],
          ],
          draft.pattern,
          (pattern) => apply({ pattern }),
        );
      colors("Warna bawahan", "bottomColor", PAL.pants);
    } else {
      choices(
        "Model sepatu",
        [
          [0, "Formal"],
          [1, "Sneaker"],
        ],
        draft.shoe,
        (shoe) => apply({ shoe }),
      );
      colors(
        "Warna sepatu",
        "shoeColor",
        [0x2b3444, 0x111111, 0x55392d, 0x966341, 0xf8f6ed, 0x386995, 0x53685c, 0x993644],
      );
    }
  }
  function accessories() {
    const list = group("Aksesori", "pf-toggles");
    for (const [key, label, glyph] of [
      ["glasses", "Kacamata", "glasses"],
      ["cap", "Topi", "cap"],
      ["lanyard", "Lanyard", "cord"],
      ["card", "Kartu ID", "card"],
      ["watch", "Jam tangan", "watch"],
    ]) {
      const b = button(label, "pf-switch", () => apply({ [key]: !draft[key] }), glyph);
      b.disabled = key === "cap" && draft.style === 3;
      b.setAttribute("role", "switch");
      b.setAttribute("aria-checked", String(!b.disabled && draft[key]));
      b.append(element("span", "pf-track"));
      list.append(b);
    }
    if (draft.style === 3) hint("Topi disembunyikan saat memakai hijab.");
    else if (draft.cap) colors("Warna topi", "hatColor", PAL.hair);
    if (draft.card && !draft.lanyard) hint("Kartu ID disematkan di dada saat lanyard dilepas.");
  }

  function noteFields() {
    const valid = office.canReadNotes && desk && desk === office.mine && day === today() && office.ready;
    note.disabled = !valid || !!office.pending;
    $("note-hint").textContent = office.repository.syncActor
      ? "Simulasi bersama hanya membagikan status meja. Catatan dinonaktifkan."
      : !office.canReadNotes
      ? "Catatan belum tersedia. Server perlu mendukung akses khusus pegawai."
      : valid
      ? "Terlihat oleh pegawai yang masuk di meja " + desk.toUpperCase() + " hari ini. Hindari informasi pribadi."
      : desk
        ? "Data meja berubah atau belum tersedia. Buka ulang profil untuk memeriksa."
        : "Pesan meja untuk menulis catatan hari ini.";
    $("note-count").textContent = note.value.length + "/48";
  }
  const sections = { person: character, hair, uniform: uniforms, clothes, glasses: accessories };
  function render() {
    const oldFocus = options.contains(document.activeElement) ? document.activeElement : null;
    const oldGroup = oldFocus?.closest("fieldset")?.querySelector("legend")?.textContent;
    const scroll = panel.scrollTop;
    options.replaceChildren();
    activity.hidden = section !== "activity";
    if (activity.hidden) sections[section]();
    else noteFields();
    if (oldFocus) {
      const next = [...options.querySelectorAll("button")].find(
        (b) =>
          b.textContent === oldFocus.textContent &&
          b.closest("fieldset").querySelector("legend").textContent === oldGroup,
      );
      next?.focus({ preventScroll: true });
    }
    panel.scrollTop = scroll;
  }
  function selectSection(key) {
    section = key;
    for (const b of tabs.children) {
      const active = b.id === "profile-" + key;
      b.setAttribute("aria-selected", String(active));
      b.tabIndex = active ? 0 : -1;
      if (active) panel.setAttribute("aria-labelledby", b.id);
    }
    render();
    panel.scrollTop = 0;
  }
  TABS.forEach(([key, label], i) => {
    const b = button(label, "pf-tab", () => selectSection(key), key);
    b.setAttribute("role", "tab");
    b.id = "profile-" + key;
    b.setAttribute("aria-controls", panel.id);
    b.onkeydown = (event) => {
      const last = TABS.length - 1;
      const index = {
        ArrowRight: (i + 1) % TABS.length,
        ArrowLeft: (i + last) % TABS.length,
        Home: 0,
        End: last,
      }[event.key];
      if (index == null) return;
      event.preventDefault();
      tabs.children[index].focus();
      selectSection(TABS[index][0]);
    };
    tabs.append(b);
  });

  const info = $("profile-sync");
  for (const item of statuses) status.add(new Option(item || "Tanpa status", item));
  note.oninput = () => {
    noteFields();
    changes();
  };
  status.onchange = changes;
  function reset() {
    draft = normalizeAvatar(office.avatar, office.model);
    day = today();
    desk = office.ready ? office.mine : draft.note?.day === day ? draft.note.desk : null;
    status.value = draft.status;
    note.value = noteFor(draft, desk, day);
    preview.setConfig(draft);
    original = snapshot();
    changes();
    selectSection(section);
  }
  let portraitKey;
  function sync() {
    const mini = $("pf-mini");
    mini.hidden = !office.user;
    $("account").querySelector("i").hidden = !!office.user;
    if (office.user) {
      const c = office.avatar || normalizeAvatar(null, office.model);
      const key = appearanceKey("portrait", c);
      if (portraitKey !== key) {
        const ctx = mini.getContext("2d");
        ctx.clearRect(0, 0, 32, 32);
        ctx.drawImage(thumbnail(c), 0, -2);
        portraitKey = key;
      }
    }
    if (!office.user) {
      note.value = "";
      if (draft) delete draft.note;
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) return;
    $("identity").textContent =
      office.user.name + (office.ready && office.mine ? " · " + office.mine.toUpperCase() : "");
    noteFields();

    dialog.querySelector(".pf-content").inert = !!office.pending;
    for (const b of dialog.querySelectorAll(".pf-footer button, [data-dismiss]"))
      b.disabled = !!office.pending;
  }
  $("pf-shuffle").prepend(icon("shuffle"));
  $("pf-shuffle").onclick = () => {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    const cut = pick([0, 1, 2, 3]);
    apply({
      cut,
      style: draft.style === 3 ? 3 : styleFor(cut),
      hair: pick(PAL.hair),
      wrapColor: pick(PAL.hair),
      topColor: pick(PAL.shirt),
      outfit: pick([-1, 1, 2, 5, 6, 7, 8]),
      bottom: pick(["long", "short", "skirt", "sarong"]),
      glasses: Math.random() < 0.3,
      bottomColor: pick(PAL.pants),
      shoeColor: pick(PAL.pants),
    });
  };
  $("pf-reset").onclick = reset;
  function cancel() {
    if (office.pending) return;
    if (snapshot() === original || confirm("Buang perubahan profil yang belum disimpan?")) dialog.close();
  }
  $("pf-cancel").onclick = dialog.querySelector("[data-dismiss]").onclick = cancel;
  dialog.oncancel = (e) => {
    e.preventDefault();
    cancel();
  };
  $("pf-save").onclick = async () => {
    noteFields();
    const next = { ...draft, status: status.value };
    if (note.disabled && (note.value.trim() || draft.note?.day === day) && day === today() && desk) {
      info.classList.add("error");
      info.textContent = "Meja berubah. Periksa reservasi sebelum menyimpan catatan.";
      return;
    }
    delete next.note;
    if (note.value.trim() && !note.disabled) next.note = { day, desk, text: note.value.trim() };
    info.classList.remove("error");
    info.textContent = "Menyimpan…";
    try {
      await office.saveAvatar(next);
      dialog.close();
      ui.toast(office.demo ? "Profil disimpan di browser ini" : "Profil berhasil disimpan");
    } catch (err) {
      info.classList.add("error");
      info.textContent =
        err.name === "TimeoutError" || err instanceof TypeError
          ? "Gagal menyimpan. Periksa koneksi dan coba lagi."
          : err.message;
    }
  };
  return {
    sync,
    open() {
      topOnly = false;
      preview.front();
      garment = "top";
      section = "person";
      if (dialog.open) return;
      dialog.showModal();
      reset();
      sync();
      tabs.firstElementChild.focus({ preventScroll: true });
    },
  };
}
