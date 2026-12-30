// Resolve references against a virtual root so a sibling checkout cannot make a test pass.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { posix } from "node:path";

const root = new URL("../", import.meta.url);
const files = new Set();
function collect(dir) {
  for (const entry of readdirSync(new URL(dir, root), { withFileTypes: true })) {
    const path = dir + entry.name;
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    if (entry.isDirectory()) collect(path + "/");
    else if (entry.isFile()) files.add(path);
  }
}
collect("");
const read = (path) => readFileSync(new URL(path, root), "utf8");
function check(file, ref) {
  const path = ref.split(/[?#]/)[0];
  if (!path || ref.startsWith("node:")) return;
  // The isolated Worker runs in workerd, never in the static site.
  if (file === "realtime/src/worker.js" && ref === "cloudflare:workers") return;
  if (file.startsWith("realtime/test/") &&
      Object.hasOwn(JSON.parse(read("realtime/package.json")).devDependencies, ref)) return;
  assert(!path.startsWith("/") && !path.includes("\\"), file + " → " + ref);
  const local = posix.join(posix.dirname(file), path.endsWith("/") ? path + "index.html" : path);
  assert(files.has(local), file + " → " + ref + " tidak ditemukan di proyek. Periksa juga kapitalisasi.");
}

for (const file of files) {
  if (!/\.(?:m?js|html)$/.test(file) || file.startsWith("vendor/")) continue;
  const text = read(file);
  for (const [, ref] of text.matchAll(
    /(?:\bfrom\s+|\bimport(?:\s+|\s*\(\s*)|\bnew URL\(\s*)["']([^"']+)["'](?!\s*\+)/g,
  ))
    check(file, ref);
  if (file.endsWith(".html"))
    for (const [, ref] of text.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) check(file, ref);
}
for (const file of files) {
  if (!file.endsWith(".css")) continue;
  for (const [, ref] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g))
    if (!ref.startsWith("data:")) check(file, ref);
}
const pack = JSON.parse(read("assets/pack.json"));
for (const group of [pack.office, pack.character, pack.portraits, ...Object.values(pack.variants)]) {
  for (const ref of Object.values(group).flat()) check("assets/pack.json", ref);
}
console.log("Modul, halaman, worker dan aset terdaftar tersedia di dalam proyek.");
