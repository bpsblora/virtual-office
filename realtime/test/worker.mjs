import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { Miniflare } from "miniflare";

const config = JSON.parse(readFileSync(new URL("../wrangler.json", import.meta.url), "utf8"));
const script = readFileSync(new URL("../" + config.main, import.meta.url), "utf8");
const [binding] = config.durable_objects.bindings;
const origin = "http://" + config.dev.ip + ":" + config.dev.port;

async function run({ store, mode = config.vars.SIREJA_MODE, office = true }, check) {
  let outbound = 0;
  const env = { SIREJA_MODE: { type: "json", value: mode } };
  if (office) env[binding.name] = { type: "durable-object", worker: config.name, exportName: binding.class_name };
  const runtime = new Miniflare({
    host: "127.0.0.1", port: 0, cf: false, resourcePersistencePath: store,
    workers: [{
      config: {
        name: config.name, compatibilityDate: config.compatibility_date, env, exports: config.exports,
        manifest: { mainModule: config.main, modules: { [config.main]: { type: "esm", contents: script } } },
      },
      dev: {
        outboundService: {
          type: "fetcher",
          handler() {
            outbound++;
            return new Response(null, { status: 403 });
          },
        },
      },
    }],
  });
  try {
    await check(async (path, status, body, init, host = origin) => {
      const response = await runtime.dispatchFetch(host + path, init);
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get("cache-control"), "no-store");
      if (status === 405) assert.equal(response.headers.get("allow"), "GET");
      assert.deepEqual(await response.json(), body);
    });
    assert.equal(outbound, 0);
  } finally {
    await runtime.dispose();
  }
}

const ok = { mode: "local-demo", status: "ok" };
const ready = { mode: "local-demo", status: "ready", schema: 1 };
const unavailable = { mode: "local-demo", status: "unavailable" };

test("Hanya menerima pemeriksaan lokal tanpa parameter atau kredensial", async () => {
  assert.equal(config.dev.ip, "127.0.0.1");
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  await run({}, async probe => {
    await probe("/health", 200, ok);
    await probe("/ready", 403, { error: "local_only" }, {}, "https://example.invalid");
    await probe("/ws", 404, { error: "not_found" });
    await probe("/reserve", 404, { error: "not_found" }, { method: "POST" });
    await probe("/ready", 405, { error: "method_not_allowed" }, { method: "POST" });
    await probe("/ready?room=other", 400, { error: "invalid_probe" });
    await probe("/ready", 400, { error: "invalid_probe" }, { headers: { Authorization: "test-only" } });
    await probe("/health", 400, { error: "invalid_probe" }, { headers: { Upgrade: "websocket" } });
  });
});

test("Mode selain demo lokal ditolak dan binding yang hilang tidak mengungkap detail", async () => {
  await run({ mode: "disabled" }, probe => probe("/health", 403, { error: "local_only" }));
  await run({ office: false }, async probe => {
    await probe("/health", 200, ok);
    await probe("/ready", 503, unavailable);
  });
});

test("37 pemeriksaan serentak memakai satu objek dan versi lain tetap utuh saat mulai ulang", async t => {
  const store = mkdtempSync(join(tmpdir(), "sireja-test-6a-"));
  t.after(() => rmSync(store, { recursive: true, force: true, maxRetries: 5 }));
  const options = { store };
  await run(options, probe => Promise.all(Array.from({ length: 37 }, () => probe("/ready", 200, ready))));
  // Miniflare also writes its own metadata.sqlite for each namespace.
  const files = readdirSync(store, { recursive: true }).filter(path =>
    dirname(path).endsWith("-" + binding.class_name) && /^[a-f0-9]+\.sqlite$/.test(basename(path)));
  assert.equal(files.length, 1);
  const db = new DatabaseSync(join(store, files[0]));
  try {
    assert.equal(db.prepare("SELECT version FROM metadata WHERE id = 1").get().version, 1);
    db.exec("UPDATE metadata SET version = 2 WHERE id = 1");
  } finally {
    db.close();
  }
  await run(options, async probe => {
    await probe("/health", 200, ok);
    await probe("/ready", 503, unavailable);
  });
  const reopened = new DatabaseSync(join(store, files[0]), { readOnly: true });
  try {
    assert.equal(reopened.prepare("SELECT version FROM metadata WHERE id = 1").get().version, 2);
  } finally {
    reopened.close();
  }
});
