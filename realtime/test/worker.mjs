import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { Miniflare } from "miniflare";

const config = JSON.parse(readFileSync(new URL("../wrangler.json", import.meta.url), "utf8"));
const script = readFileSync(new URL("../" + config.main, import.meta.url), "utf8");
const positionModule = readFileSync(new URL("../../js/network/position.js", import.meta.url), "utf8");
const [binding] = config.durable_objects.bindings;
const origin = "http://" + config.dev.ip + ":" + config.dev.port;

async function run({ store, mode = config.vars.SIREJA_MODE, office = true, port = 0 }, check) {
  let outbound = 0;
  const env = { SIREJA_MODE: { type: "json", value: mode } };
  if (office) env[binding.name] = { type: "durable-object", worker: config.name, exportName: binding.class_name };
  const runtime = new Miniflare({
    host: "127.0.0.1", port, cf: false, resourcePersistencePath: store,
    workers: [{
      config: {
        name: config.name, compatibilityDate: config.compatibility_date, env, exports: config.exports,
        manifest: {
          mainModule: "realtime/" + config.main,
          modules: {
            ["realtime/" + config.main]: { type: "esm", contents: script },
            "js/network/position.js": { type: "esm", contents: positionModule },
          },
        },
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
    await runtime.ready;
    await check(async (path, status, body, init, host = origin) => {
      const response = await runtime.dispatchFetch(host + path, init);
      assert.equal(response.status, status, path);
      assert.equal(response.headers.get("cache-control"), "no-store");
      if (status === 405) assert.equal(response.headers.get("allow"), "GET");
      assert.deepEqual(await response.json(), body);
    }, (path, init) => runtime.dispatchFetch(origin + path, init));
    assert.equal(outbound, 0);
  } finally {
    await runtime.dispose();
  }
}

const ok = { mode: "local-demo", status: "ok" };
const ready = { mode: "local-demo", status: "ready", schema: 2 };
const unavailable = { mode: "local-demo", status: "unavailable" };

if (["6B", "6C", "6D"].some(phase => process.env["SIREJA_REVIEW_" + phase] === "1")) {
  test("Chrome menyinkronkan gerak, kehadiran dan status meja lewat Worker sementara", async () => {
    const { review } = await import("../../tools/review-6B.mjs");
    await run({ port: config.dev.port }, review);
  });
}

test("Hanya menerima pemeriksaan lokal tanpa parameter atau kredensial", async () => {
  assert.equal(config.dev.ip, "127.0.0.1");
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  await run({}, async probe => {
    await probe("/health", 200, ok);
    await probe("/ready", 403, { error: "local_only" }, {}, "https://example.invalid");
    await probe("/ws", 403, { error: "local_only" });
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
    assert.equal(db.prepare("SELECT version FROM metadata WHERE id = 1").get().version, 2);
    db.exec("DROP TABLE demo_desks; UPDATE metadata SET version = 1 WHERE id = 1");
  } finally {
    db.close();
  }
  // Reopen the original 6A schema, migrate once, then simulate a newer build.
  await run(options, probe => probe("/ready", 200, ready));
  const migrated = new DatabaseSync(join(store, files[0]));
  try {
    assert.equal(migrated.prepare("SELECT count(*) AS n FROM demo_desks").get().n, 0);
    migrated.exec("UPDATE metadata SET version = 3 WHERE id = 1");
  } finally {
    migrated.close();
  }
  await run(options, async probe => {
    await probe("/health", 200, ok);
    await probe("/ready", 503, unavailable);
    await probe("/desks", 503, unavailable, { headers });
  });
  const reopened = new DatabaseSync(join(store, files[0]), { readOnly: true });
  try {
    assert.equal(reopened.prepare("SELECT version FROM metadata WHERE id = 1").get().version, 3);
  } finally {
    reopened.close();
  }
});

const headers = { Origin: "http://127.0.0.1:3000" };
const ws = { headers: { ...headers, Upgrade: "websocket" } };
const post = data => ({ method: "POST", headers, body: JSON.stringify(data) });
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
const reserve = { day: today(), action: "reserve", deskId: "ipds-6", actor: "a" };

async function listen(send) {
  const response = await send("/ws", ws);
  assert.equal(response.status, 101);
  const socket = response.webSocket;
  const messages = [];
  socket.addEventListener("message", event => messages.push(JSON.parse(event.data)));
  socket.accept();
  return { socket, messages };
}

const presence = (peer, online) => ({ type: "presence", peer, online });
async function expectFrames(listener, ...frames) {
  const limit = Date.now() + 3000;
  while (listener.messages.length < frames.length && Date.now() < limit)
    await new Promise(resolve => setTimeout(resolve, 15));
  assert.deepEqual(listener.messages.splice(0), frames);
}

test("Hanya akun yang masuk menerima daftar, satu akun dihitung sekali hingga jendela terakhir ditutup", async () => {
  await run({}, async (probe, send) => {
    const guest = await listen(send), a = await listen(send), b = await listen(send), copy = await listen(send);
    const aIn = presence("demo-a", true), aOut = presence("demo-a", false);
    const bIn = presence("demo-b", true), bOut = presence("demo-b", false);
    a.socket.send("join:a");
    await expectFrames(a, bOut, aIn);
    b.socket.send("join:b");
    await expectFrames(b, aIn, bIn);
    await expectFrames(a, bIn);
    copy.socket.send("join:b");
    await expectFrames(copy, aIn, bIn);
    b.socket.send("leave");
    b.socket.send("join:b");
    await expectFrames(b, aIn, bIn);
    b.socket.send("leave");
    copy.socket.close();
    await expectFrames(a, bOut);
    a.socket.send("renew");
    await expectFrames(a, bOut, aIn);
    b.socket.send("join:b");
    await expectFrames(b, aIn, bIn);
    await expectFrames(a, bIn);
    const closed = new Promise(resolve => a.socket.addEventListener("close", resolve));
    a.socket.send(JSON.stringify(bOut));
    assert.equal((await closed).code, 1008);
    await expectFrames(b, aOut);
    await probe("/desks", 200, { tgl: today(), desks: {} }, { headers });
    assert.deepEqual(guest.messages, []);
    guest.socket.close();
    b.socket.close();
  });
});

const point = { type: "position", floor: 1, x: 1088, y: 1200, row: 0, seat: null };
const sendPoint = (client, fields = {}) => client.socket.send(JSON.stringify({ ...point, ...fields }));

test("Posisi terakhir hanya untuk rekan yang masuk dan tidak mengubah reservasi", async () => {
  await run({}, async (probe, send) => {
    const a = await listen(send), guest = await listen(send), b = await listen(send);
    const aIn = presence("demo-a", true), bIn = presence("demo-b", true);
    a.socket.send("join:a");
    await expectFrames(a, presence("demo-b", false), aIn);
    sendPoint(a);
    a.socket.send("renew");
    await expectFrames(a, presence("demo-b", false), aIn);
    b.socket.send("join:b");
    await expectFrames(b, aIn, bIn, { ...point, peer: "demo-a" });
    await expectFrames(a, bIn);
    const upstairs = { floor: 2, x: 941, y: 505, row: 1 };
    sendPoint(a, upstairs);
    await expectFrames(b, { ...point, ...upstairs, peer: "demo-a" });
    const duplicate = await listen(send);
    duplicate.socket.send("join:a");
    await expectFrames(duplicate, bIn, aIn);
    sendPoint(duplicate);
    await expectFrames(b, { ...point, peer: "demo-a" });
    duplicate.socket.close();
    await expectFrames(b, { ...point, ...upstairs, peer: "demo-a" });
    assert.deepEqual(a.messages, []);
    assert.deepEqual(guest.messages, []);
    await probe("/desks", 200, { tgl: today(), desks: {} }, { headers });
    for (const client of [a, guest, b]) client.socket.close();
  });
});

test("Tamu, identitas palsu, koordinat liar dan banjir posisi ditolak", { timeout: 12000 }, async () => {
  await run({}, async (_, send) => {
    for (const invalid of [null, { peer: "demo-b" }, { token: "test" }, { x: -5 }, { floor: 3 },
      { y: 1600, floor: 2 }, { row: 5 }, { seat: [300, 300] }, "burst"]) {
      const client = await listen(send);
      if (invalid !== null) {
        client.socket.send("join:a");
        await expectFrames(client, presence("demo-b", false), presence("demo-a", true));
      }
      const closed = new Promise(resolve => client.socket.addEventListener("close", resolve));
      if (invalid === "burst") {
        for (let i = 0; i < 8; i++) sendPoint(client, { x: 1088 + i });
      } else sendPoint(client, invalid);
      assert.equal((await closed).code, 1008);
    }
  });
});

if (process.env.SIREJA_LEASE_TEST === "1") {
  test("Alarm mengeluarkan sesi diam, sementara akun yang memperbarui koneksi tetap hadir", { timeout: 100000 }, async () => {
    await run({}, async (probe, send) => {
      const a = await listen(send), b = await listen(send);
      a.socket.send("join:a");
      await expectFrames(a, presence("demo-b", false), presence("demo-a", true));
      b.socket.send("join:b");
      await expectFrames(b, presence("demo-a", true), presence("demo-b", true));
      sendPoint(b);
      await expectFrames(a, presence("demo-b", true), { ...point, peer: "demo-b" });
      const closed = new Promise(resolve => b.socket.addEventListener("close", resolve));
      const renewal = setInterval(() => a.socket.send("renew"), 30000);
      try {
        assert.equal((await closed).code, 4000);
        const event = a.messages.find(frame => frame.type === "presence" && !frame.online);
        assert.deepEqual(event, presence("demo-b", false));
        a.messages.length = 0;
        a.socket.send("renew");
        await expectFrames(a, presence("demo-b", false), presence("demo-a", true));
      } finally {
        clearInterval(renewal);
        a.socket.close();
      }
    });
  });
}

test("Layanan demo memeriksa asal, kolom, hari WIB dan daftar meja", async () => {
  await run({}, async (probe, send) => {
    for (const path of ["/ws", "/desks"]) {
      await probe(path, 403, { error: "local_only" }, { headers: { Origin: "https://example.invalid" } });
      await probe(path, 403, { error: "local_only" }, { headers: { ...headers, Authorization: "test" } });
      await probe(path + "?room=2", 400, { error: "invalid_request" }, ws);
    }
    await probe("/ws", 400, { error: "invalid_request" }, { headers });
    for (const invalid of [{ deskId: "tu-8" }, { actor: "c" }, { note: "test" }, { action: "other" }]) {
      await probe("/desks", 400, { error: "invalid_change" }, post({ ...reserve, ...invalid }));
    }
    await probe("/desks", 409, { error: "day_changed" }, post({ ...reserve, day: "2000-01-01" }));
    const ids = JSON.parse(readFileSync(new URL("../../tests/fixtures/desk-ids.json", import.meta.url)));
    for (const deskId of Object.values(ids).flat()) {
      const response = await send("/desks", post({ ...reserve, deskId, action: "cancel" }));
      assert.equal(response.status, 409, deskId);
      assert.equal(response.headers.get("access-control-allow-origin"), headers.Origin);
      assert.deepEqual(await response.json(), { error: "conflict" });
    }
    await probe("/desks", 200, { tgl: today(), desks: {} }, { headers });
  });
});

test("Dua pendengar menerima perubahan sah saja, tanpa identitas atau catatan", { timeout: 12000 }, async () => {
  await run({}, async (probe, send) => {
    const a = await listen(send), b = await listen(send);
    const results = await Promise.all(["a", "b"].map(actor => send("/desks", post({ ...reserve, actor }))));
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
    const actor = results[0].ok ? "a" : "b";
    const other = actor === "a" ? "b" : "a";
    await Promise.all(results.map(r => r.json()));
    await probe("/desks", 409, { error: "conflict" }, post({ ...reserve, actor, deskId: "tu-1" }));
    await probe("/desks", 409, { error: "conflict" }, post({ ...reserve, actor: other, action: "cancel" }));
    await probe("/desks", 200, { tgl: today(), desks: { "ipds-6": actor } }, { headers });
    await probe("/desks", 200, { tgl: today(), desks: {} }, post({ ...reserve, actor, action: "cancel" }));
    const change = { type: "desk:changed", day: today(), deskId: "ipds-6" };
    const closed = new Promise(resolve => a.socket.addEventListener("close", resolve));
    a.socket.send(JSON.stringify(change));
    assert.equal((await closed).code, 1008);
    b.socket.close();
    for (const listener of [a, b]) assert.deepEqual(listener.messages, [change, change]);
  });
});
