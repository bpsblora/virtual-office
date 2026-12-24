import { canvas, pivot, poses, specs, tiles } from "./systems/art.js";
import { assetKeys, getJSON, loadPack } from "./systems/pack.js";
import { createPlan } from "./systems/plan.js";
import { download, template } from "./studio.js";
import { $ } from "./ui.js";

async function build() {
  const [colliders, a, b] = await Promise.all(
    ["colliders", "lantai1", "lantai2"].map((k) => getJSON("./maps/" + k + ".json")),
  );
  const plans = [a, b].map((map, i) => createPlan(map, i + 1, colliders));
  const { art } = await loadPack(await getJSON("./assets/pack.json"), colliders, plans);
  const groups = { poses: [], furniture: [], tilesets: [] };
  for (const k of assetKeys(plans)) {
    groups[poses[k] ? "poses" : tiles.includes(k) ? "tilesets" : "furniture"].push(k);
  }
  const ctx = $("avatar").getContext("2d");
  ctx.drawImage(art.stand, 0, 0);
  ctx.drawImage(template("stand", colliders), 0, 0);
  groups.furniture.sort();
  for (const [id, keys] of Object.entries(groups)) {
    for (const key of keys) {
      const [w, h] = specs[key],
        pose = poses[key],
        image = art[key];
      const card = document.createElement("div"),
        box = document.createElement("div");
      card.className = "card";
      const thumbnail = pose ? canvas(32, 64) : image;
      if (pose) thumbnail.getContext("2d").drawImage(image, 0, 0);
      thumbnail.style.width = thumbnail.width * 2 + "px";
      box.append(thumbnail);
      const title = document.createElement("strong"),
        info = document.createElement("p");
      title.textContent = key + ".png";
      info.textContent = w + " × " + h + " px";
      if (pose) info.append(document.createElement("br"), pose.name + " · " + pose.cols + " × " + pose.rows);
      if (id === "furniture")
        info.append(document.createElement("br"), "Acuan (" + pivot(key).join(", ") + ")");
      card.append(box, title, info);
      for (const [label, name] of [
        ["Pola", "pola"],
        ["Contoh", "contoh"],
      ]) {
        const button = document.createElement("button");
        button.textContent = label;
        button.setAttribute("aria-label", "Unduh " + name + " " + key);
        button.onclick = () => download(name === "pola" ? template(key, colliders) : image, name + "-" + key);
        card.append(button);
      }
      $(id).append(card);
    }
  }
}
build().catch(() => {
  $("error").textContent = "Katalog gagal dimuat. Buka kembali melalui server lokal.";
});
