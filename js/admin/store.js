import { layoutModel } from "./layout.js";
import { extendColliders } from "./orientation.js";

export async function createLayoutStore(sources, colliders, demo, published) {
  extendColliders(colliders);
  const model = layoutModel(sources, colliders);
  const key = "sireja.v2.layout." + (demo ? "demo" : "office");
  const store = { model, key, published: model.defaults, warning: "", recovery: null };
  function unavailable(error, message) {
    store.recovery = error.draft ? error : null;
    store.warning = store.recovery ? "Buka editor untuk menyesuaikan denah lama." : message;
  }
  // Keep the expensive path checks off the Phaser and input thread.
  function verify(layout) {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL("./validate-worker.js", import.meta.url), { type: "module" });
      const stop = () => {
        clearTimeout(timeout);
        worker.terminate();
      };
      const timeout = setTimeout(() => {
        stop();
        reject(Error("Pemeriksaan jalur terlalu lama. Coba kembali."));
      }, 30000);
      worker.onmessage = ({ data }) => {
        stop();
        if (data.error) reject(Object.assign(Error(data.error), { draft: data.draft }));
        else resolve(data.layout);
      };
      worker.onerror = () => {
        stop();
        reject(Error("Pemeriksa denah gagal dimuat."));
      };
      worker.postMessage({ layout, sources, colliders });
    });
  }
  if (published === undefined) store.warning = "Denah publik tidak terbaca. Denah dasar digunakan.";
  else if (published !== null) {
    try {
      store.published = await verify(published);
    } catch (err) {
      unavailable(err, "Denah publik tidak valid. Denah dasar digunakan.");
    }
  }
  store.current = store.published;
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      store.current = await verify(JSON.parse(saved));
      store.recovery = null;
      store.warning = "";
    }
  } catch (err) {
    unavailable(err, "Denah lokal tidak bisa dibaca. Periksa denah di editor.");
  }
  store.verify = verify;
  store.plans = () => store.current.floors.map((layout, i) => model.build(i, layout));
  store.save = (layout) => {
    const json = JSON.stringify(layout);
    if (json === JSON.stringify(store.published)) localStorage.removeItem(key);
    else localStorage.setItem(key, json);
    store.current = layout;
    store.recovery = null;
  };
  return store;
}
