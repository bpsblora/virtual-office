import { $ } from "../ui.js";
import { layoutLogin } from "../network/repository.js";
import { sessionDuration, validUntil } from "../network/session.js";
import { createStage } from "./stage.js";
import { openingRange } from "./layout.js";
import { catalog, turns } from "./orientation.js";
import { tools } from "../systems/plan.js";
import { pivot } from "../systems/art.js";

const sessionKey = "sireja.v2.admin.until";
const names = { desks: "Meja reservasi", furniture: "Furnitur", doors: "Pintu", windows: "Jendela" };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const title = (key) => catalog[key] || "Kursi";
const copy = (value) => structuredClone(value);
export function initAdmin(ui, store) {
  const { demo } = ui.office,
    { model } = store;
  const login = $("admin-login"),
    dialog = $("layout-editor"),
    list = $("ed-list"),
    panel = $("ed-panel");
  let until = 0,
    expiry,
    attempt = 0,
    session = 0,
    busy = false;
  if (!demo)
    try {
      const saved = sessionStorage.getItem(sessionKey);
      if (validUntil(Number(saved))) until = Number(saved);
      else if (saved !== null) sessionStorage.removeItem(sessionKey);
    } catch {}
  const authorized = () => demo || validUntil(until);
  function expire() {
    until = 0;
    clearTimeout(expiry);
    try {
      sessionStorage.removeItem(sessionKey);
    } catch {}
    if (dialog.open) dialog.close();
  }

  $("admin-open").onclick = () => {
    if (!ui.map || ui.office.pending) return ui.toast("Tunggu proses sebelumnya selesai.");
    if (authorized()) return open();
    $("admin-error").textContent = "";
    $("admin-password").value = "";
    login.showModal();
  };
  login.onclose = () => {
    attempt++;
    $("admin-password").value = "";
    $("admin-form").querySelector("button").disabled = false;
  };
  $("admin-form").onsubmit = async (e) => {
    e.preventDefault();
    const seq = ++attempt,
      submit = e.currentTarget.querySelector("button");
    submit.disabled = true;
    $("admin-error").textContent = "";
    try {
      await layoutLogin($("admin-name").value.trim(), $("admin-password").value);
      if (seq !== attempt || !login.open) return;
      until = Date.now() + sessionDuration;
      try {
        sessionStorage.setItem(sessionKey, String(until));
      } catch {}
      login.close();
      open();
    } catch (err) {
      if (seq === attempt)
        $("admin-error").textContent =
          err instanceof TypeError ? "Server admin tidak dapat dihubungi." : err.message;
    } finally {
      if (seq === attempt) {
        submit.disabled = false;
        $("admin-password").value = "";
      }
    }
  };
  let data, i, tab, code, plan, undo, redo, gesture, warning;
  const floor = () => data.floors[i],
    base = () => model.bases[i];
  const dirty = () => JSON.stringify(data) !== JSON.stringify(store.current);
  function message(text = "", bad = false) {
    $("ed-message").classList.toggle("error", bad);
    $("ed-message").textContent =
      text || (dirty() ? "Perubahan belum disimpan." : "Pilih objek lalu seret untuk memindahkan.");
  }
  function current() {
    if (!code) return null;
    const [type, k] = code.split(":"),
      index = Number(k),
      item = floor()[type][index];
    if (item == null) return null;
    if (type === "doors" || type === "windows") {
      const [x, y, u, v] = plan[type][index];
      return {
        type,
        index,
        x: (x + u) / 2,
        y: (y + v) / 2,
        offset: item,
        range: openingRange(base(), type, index),
      };
    }
    return { type, index, x: item.x, y: item.y, key: item.key || base().desks[index].key, item };
  }
  function rebuild(redraw = true) {
    plan = model.build(i, floor());
    const result = model.placement(plan);
    warning = result.message;
    stage.set(plan, code, tab === "openings", redraw, result.flagged);
  }
  function controls() {
    const o = current(),
      opening = o?.range;
    $("ed-controls").hidden = !o;
    $("ed-focus").hidden = !o;
    $("ed-copy").hidden = o?.type !== "furniture";
    $("ed-facilities").hidden = o?.type !== "desks";
    if (o?.type === "desks")
      for (const button of $("ed-tools").children)
        button.setAttribute("aria-pressed", o.item.tools.includes(button.dataset.tool));
    $("ed-hint").textContent =
      tab === "openings"
        ? "Hijau menandai pintu, biru menandai jendela. Geser sepanjang dinding."
        : "Hijau menandai meja reservasi, biru menandai furnitur. Geser area kosong untuk menjelajah saat diperbesar.";
    if (!o) return;
    for (const axis of ["x", "y"]) {
      const input = $("ed-" + axis);
      input.value = o[axis];
      input.step = opening ? "any" : 1;
      input.disabled = !!opening && (opening.axis !== axis || opening.min === opening.max);
    }
    $("ed-turn").hidden = !!opening || turns(o.key) === 1;
    $("ed-delete").hidden = o.type !== "furniture";
    if (opening) {
      if (opening.min === opening.max) $("ed-hint").textContent = "Bukaan ini terkunci pada posisi asal.";
    } else {
      $("ed-turn").disabled = turns(o.key) === 1;
      $("ed-delete").disabled = o.type === "desks";
      $("ed-hint").textContent =
        o.type === "desks"
          ? "Kursi ikut berpindah dan berputar. ID reservasi " + o.item.id + " tetap."
          : "Gunakan tombol panah untuk bergeser, R untuk memutar, atau Delete untuk menghapus.";
    }
  }
  function render(redraw = true) {
    rebuild(redraw);
    $("ed-first").setAttribute("aria-pressed", i === 0);
    $("ed-second").setAttribute("aria-pressed", i === 1);
    for (const name of ["objects", "openings", "add"])
      $("ed-" + name).setAttribute("aria-pressed", tab === name);
    $("ed-selection").hidden = tab === "add";
    $("ed-catalog").hidden = tab !== "add";
    $("ed-label").textContent = tab === "openings" ? "Pintu dan jendela" : "Meja dan furnitur";
    list.replaceChildren(new Option("Pilih di denah atau dari daftar", ""));
    for (const type of tab === "openings" ? ["doors", "windows"] : ["desks", "furniture"]) {
      const group = document.createElement("optgroup");
      group.label = names[type];
      floor()[type].forEach((o, k) => {
        const label = o.id
          ? o.id.toUpperCase() + " · " + plan.desks[k].room
          : (o.key ? title(o.key) : names[type]) + " " + (k + 1);
        group.append(new Option(label, type + ":" + k));
      });
      list.append(group);
    }
    list.value = code || "";
    controls();
    $("ed-undo").disabled = !undo.length;
    $("ed-redo").disabled = !redo.length;
    $("ed-save").disabled = !dirty();
    message(warning, !!warning);
  }
  function snapshot() {
    return { data: copy(data), i, tab, code };
  }
  function record(prev) {
    if (JSON.stringify(prev.data) === JSON.stringify(data)) return;
    undo.push(prev);
    if (undo.length > 50) undo.shift();
    redo = [];
  }
  function restore(from, to) {
    if (!from.length || busy || gesture) return;
    to.push(snapshot());
    const old = i;
    ({ data, i, tab, code } = from.pop());
    render();
    if (old !== i) stage.fit();
  }
  function pick(next, reveal) {
    if (tab === "add" && next) tab = "objects";
    code = next || null;
    render(false);
    const o = current();
    if (o && reveal) stage.reveal(o.x, o.y);
    if (o) panel.scrollTop = 0;
    return o;
  }
  function move(o, dx, dy) {
    if (o.range) {
      const { axis, min, max } = o.range;
      floor()[o.type][o.index] = clamp(o.offset + Math.round(axis === "x" ? dx : dy), min, max);
    } else {
      const item = floor()[o.type][o.index];
      item.x = clamp(Math.round(o.x + dx), 192, 1792);
      item.y = clamp(Math.round(o.y + dy), 192, 1472);
    }
  }
  const step = () => Number($("ed-grid").value);
  const snap = (v) => Math.round(v / step()) * step();
  const stage = createStage($("ed-map"), ui.pack, {
    zoom: (z) => {
      $("ed-fit").textContent = Math.round(z * 100) + "%";
    },
    pick(next) {
      if (busy || !authorized()) return;
      const start = pick(next, false);
      if (start) gesture = { start, before: snapshot() };
    },
    drag(x, y) {
      if (!gesture) return;
      move(gesture.start, snap(x), snap(y));
      rebuild(false);
      controls();
      message(warning || "Lepaskan untuk menempatkan objek.", !!warning);
    },
    end(cancel) {
      if (!gesture) return;
      if (cancel) data = gesture.before.data;
      else record(gesture.before);
      gesture = null;
      render();
    },
  });
  function edit(fn) {
    if (busy || gesture || !authorized()) return;
    const before = snapshot();
    fn(current());
    record(before);
    render();
  }
  function nudge(dx, dy) {
    edit((o) => {
      if (o) move(o, dx, dy);
    });
  }
  for (const axis of ["x", "y"])
    $("ed-" + axis).onchange = (e) => {
      const value = e.target.valueAsNumber,
        o = current();
      if (!o || !Number.isFinite(value)) return controls();
      nudge(axis === "x" ? value - o.x : 0, axis === "y" ? value - o.y : 0);
      const now = current();
      stage.reveal(now.x, now.y);
    };
  for (const [key, label] of Object.entries(tools)) {
    const button = document.createElement("button");
    button.textContent = label;
    button.dataset.tool = key;
    button.onclick = () =>
      edit((o) => {
        if (o?.type !== "desks") return;
        const props = new Set(o.item.tools);
        if (props.has(key)) props.delete(key);
        else props.add(key);
        o.item.tools = Object.keys(tools).filter((k) => props.has(k));
      });
    $("ed-tools").append(button);
  }
  list.onchange = () => pick(list.value, true);
  $("ed-focus").onclick = () => {
    const o = current();
    if (o) stage.focus(o.x, o.y);
  };
  $("ed-copy").onclick = () => {
    if (current()?.type !== "furniture") return;
    if (floor().furniture.length >= 150) return message("Batas 150 furnitur per lantai.", true);
    edit((o) => {
      const target = plan.furniture.filter((f) => !f.desk)[o.index];
      const box = target.boxes[0];
      const width = box[2] - box[0] + 16,
        height = box[3] - box[1] + 16;
      const index = floor().furniture.push({ ...o.item }) - 1;
      const clone = floor().furniture[index];
      for (const [dx, dy] of [
        [width, 0],
        [-width, 0],
        [0, height],
        [0, -height],
      ]) {
        clone.x = clamp(snap(o.x + dx), 192, 1792);
        clone.y = clamp(snap(o.y + dy), 192, 1472);
        const candidate = model.build(i, floor());
        if (!model.placement(candidate).flagged.has(candidate.furniture.at(-1))) break;
      }
      code = "furniture:" + index;
      stage.reveal(clone.x, clone.y);
    });
  };
  $("ed-turn").onclick = () =>
    edit((o) => {
      if (o?.item) o.item.turn = (o.item.turn + 1) % turns(o.key);
    });
  $("ed-delete").onclick = () =>
    edit((o) => {
      if (o?.type === "furniture") {
        floor().furniture.splice(o.index, 1);
        code = null;
      }
    });
  for (const [key, label] of Object.entries(catalog)) {
    const b = document.createElement("button"),
      thumb = document.createElement("canvas");
    thumb.width = thumb.height = 48;
    const img = ui.pack.art[key],
      ctx = thumb.getContext("2d");
    const [px, py] = pivot(key);
    const scale = Math.min(1, 48 / Math.max(img.width, img.height)) * 1.18;
    ctx.drawImage(
      img,
      24 - px * scale,
      24 - (py - (key === "tanaman" ? 14 : 10)) * scale,
      img.width * scale,
      img.height * scale,
    );
    b.append(thumb, label);
    b.dataset.item = key;
    b.onclick = () => {
      if (floor().furniture.length >= 150) return message("Batas 150 furnitur per lantai.", true);
      const p = stage.center();
      edit(() => {
        const index = floor().furniture.push({ key, x: snap(p.x), y: snap(p.y), turn: 0 }) - 1;
        tab = "objects";
        code = "furniture:" + index;
      });
      panel.scrollTop = 0;
      if (!warning) message("Objek baru di tengah tampilan. Geser ke posisi yang diinginkan.");
    };
    $("ed-catalog").append(b);
  }
  for (const name of ["objects", "openings", "add"])
    $("ed-" + name).onclick = () => {
      tab = name;
      code = null;
      render(false);
      panel.scrollTop = 0;
    };
  ["first", "second"].forEach(
    (id, n) =>
      ($("ed-" + id).onclick = () => {
        i = n;
        code = null;
        stage.fit();
        render();
        panel.scrollTop = 0;
      }),
  );
  $("ed-fit").onclick = stage.fit;
  $("ed-minus").onclick = () => stage.magnify(0.8);
  $("ed-plus").onclick = () => stage.magnify(1.25);
  $("ed-undo").onclick = () => restore(undo, redo);
  $("ed-redo").onclick = () => restore(redo, undo);
  $("ed-reset").onclick = () =>
    edit(() => {
      data = copy(store.published);
      code = null;
      tab = "objects";
    });
  dialog.onkeydown = (e) => {
    if (busy || gesture || e.target.matches("input,select,textarea") || e.altKey) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) restore(redo, undo);
        else restore(undo, redo);
      } else if (e.key.toLowerCase() === "y") {
        e.preventDefault();
        restore(redo, undo);
      }
      return;
    }
    if (!code) return;
    const amount = e.shiftKey ? 1 : step();
    const arrow = {
      ArrowLeft: [-amount, 0],
      ArrowRight: [amount, 0],
      ArrowUp: [0, -amount],
      ArrowDown: [0, amount],
    }[e.key];
    if (arrow) {
      e.preventDefault();
      nudge(...arrow);
    } else if (e.key.toLowerCase() === "r") $("ed-turn").click();
    else if (e.key === "Delete") $("ed-delete").click();
  };

  function applyLayout(layout) {
    store.save(layout);
    const plans = store.plans();
    ui.desks = plans.flatMap((plan) => plan.desks);
    ui.selected = null;
    ui.hover(null);
    ui.bus.emit("layout:applied", { plans, floor: i + 1 });
  }
  function lock(on) {
    busy = on;
    $("ed-body").inert = on;
    dialog.setAttribute("aria-busy", String(on));
  }
  function importDraft(layout) {
    const before = snapshot();
    data = layout;
    code = null;
    tab = "objects";
    record(before);
    render();
    stage.fit();
  }
  async function verify(action, file) {
    if (busy || gesture || !authorized()) return;
    const id = session;
    lock(true);
    message("Memeriksa jalur kedua lantai…");
    try {
      let raw = data;
      if (file) {
        if (file.size > 200000) throw Error("Berkas melebihi 200 KB.");
        raw = JSON.parse(await file.text());
      }
      const result = await store.verify(raw);
      if (id !== session || !dialog.open || !authorized()) return;
      if (action === "save") {
        applyLayout(result);
        dialog.close();
        ui.toast("Denah kedua lantai disimpan di browser ini.");
      } else if (action === "import") {
        importDraft(result);
        message("Impor berhasil. Periksa kedua lantai sebelum menyimpan.");
      } else if (action === "export") {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
        );
        link.download = "layout.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
        message("Denah diekspor. Berkas hanya memuat tata ruang.");
      } else message("Jalur ke semua meja, pintu masuk dan tangga dapat dilalui.");
    } catch (err) {
      if (id !== session || !dialog.open || !authorized()) return;
      if (action === "import" && err.draft) {
        importDraft(err.draft);
        message("Draf lama perlu disesuaikan. " + err.message, true);
      } else message(err instanceof SyntaxError ? "Berkas JSON tidak valid." : err.message, true);
    } finally {
      if (id === session) lock(false);
    }
  }
  $("ed-test").onclick = () => verify("test");
  $("ed-save").onclick = () => verify("save");
  $("ed-export").onclick = () => verify("export");
  $("ed-import").onclick = () => $("ed-file").click();
  $("ed-file").onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) verify("import", file);
  };
  function leave(logout) {
    if (busy || gesture) return;
    if (dirty() && !confirm("Tutup editor dan buang perubahan yang belum disimpan?")) return;
    if (logout) expire();
    else dialog.close();
  }
  $("ed-close").onclick = () => leave(false);
  $("ed-logout").onclick = () => leave(true);
  dialog.oncancel = (e) => {
    e.preventDefault();
    leave(false);
  };
  dialog.onclose = () => {
    session++;
    lock(false);
    ui.bus.emit("editor:active", false);
    clearTimeout(expiry);
    stage.clear();
    data = plan = gesture = undo = redo = null;
  };
  function open() {
    session++;
    i = ui.map.floor - 1;
    tab = "objects";
    code = null;
    undo = [];
    redo = [];
    data = copy(store.recovery?.draft ?? store.current);
    $("ed-mode").textContent = demo ? "Simulasi · Lokal" : "Admin · Lokal";
    $("ed-logout").hidden = demo;
    $("ed-files").open = false;
    ui.bus.emit("editor:active", true);
    dialog.showModal();
    stage.resize();
    stage.fit();
    render();
    if (store.recovery) message("Draf lama perlu disesuaikan. " + store.recovery.message, true);
    panel.scrollTop = 0;
    if (!demo)
      expiry = setTimeout(
        () => {
          expire();
          ui.toast("Sesi admin berakhir. Silakan masuk kembali.");
        },
        Math.max(0, until - Date.now()),
      );
  }
}
