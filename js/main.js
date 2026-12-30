import { createEvents } from "./events.js";
import { createLayoutStore } from "./admin/store.js";
import { addDirections } from "./admin/art.js";
import { initAdmin } from "./admin/editor.js";
import { getJSON, loadPack, loadPortrait, decodePNG } from "./systems/pack.js";
import { modelKeys } from "./systems/gait.js";
import { OfficeScene } from "./scenes/OfficeScene.js";
import { Office } from "./network/office.js";
import { syncDemo } from "./network/sync.js";
import { ENDPOINT } from "./network/config.js";
import { OfficeUI, $ } from "./ui.js";
import { initStudio } from "./studio.js";

async function boot() {
  const [first, second, colliders, config, published] = await Promise.all([
    getJSON("./maps/lantai1.json"),
    getJSON("./maps/lantai2.json"),
    getJSON("./maps/colliders.json"),
    getJSON("./assets/pack.json"),
    getJSON("./maps/layout.json").catch(() => undefined),
  ]);

  const params = new URLSearchParams(location.search);
  const demo = !ENDPOINT || params.has("demo") || params.has("sync");
  const layout = await createLayoutStore([first, second], colliders, demo, published);
  const plans = layout.plans();
  const requested = params.get("karakter");
  const model = demo && modelKeys.includes(requested) && config.variants?.[requested] ? requested : "pria";
  const character = config.variants?.[model] || config.character;
  const pack = await loadPack({ ...config, character }, colliders, layout.model.bases);
  addDirections(pack, colliders, layout.model.bases);
  pack.model = model;
  pack.paths = character;
  pack.locked = new Set();
  for (const key of ["walk", "run"]) {
    if (
      config.footLock &&
      pack.supplied.has(key) &&
      character[key]?.length === 1 &&
      character[key][0] === "characters/" + (model === "pria" ? "base" : model) + "/" + key + ".png"
    )
      pack.locked.add(key);
  }
  const portrait = pack.supplied.has("stand") && loadPortrait(config, model, pack);

  // Only the synthetic office has pre-assigned designs for other employees.
  pack.guestSheets = {};
  if (demo)
    await Promise.all(
      modelKeys.map(async (kind) => {
        if (kind === model) return;
        const preset = kind === "pria" ? config.character : config.variants?.[kind];
        const path = preset?.sit?.[0];
        if (!path || !/^characters\/[a-z_-]+\/sit\.png$/.test(path)) return;
        try {
          const res = await fetch("./assets/" + path);
          if (!res.ok) throw Error(path);
          pack.guestSheets["sit-" + kind] = await decodePNG(await res.blob(), "sit");
        } catch {
          pack.warnings.push("Pose duduk " + kind + " gagal dimuat.");
        }
      }),
    );
  await portrait;
  const bus = createEvents();
  const change = () => bus.emit("office:changed");
  const repository = ENDPOINT && demo ? syncDemo(params, location.origin, model, plans, change) : undefined;
  const office = new Office(demo, change, model, repository);
  const ui = new OfficeUI(plans, pack, office, bus);
  const scene = new OfficeScene(plans, pack, office, bus);
  initStudio(ui, pack, colliders);
  initAdmin(ui, layout);
  new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "stage",
    banner: false,
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    input: { mouse: false, touch: false, keyboard: false },
    scene,
  });
  if (layout.warning) ui.toast(layout.warning);
  if (pack.warnings.length) {
    ui.toast("Periksa aset di Studio aset.");
    console.warn(pack.warnings.join("\n"));
  }
}
boot().catch((error) => {
  console.error(error);
  $("load").textContent = "Kantor gagal dimuat. Periksa server lokal, denah dan assets/pack.json.";
});
