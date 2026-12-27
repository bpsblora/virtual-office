// Synthetic rehearsal only. This entry point has no production connection or source option.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { withLab } from "./pg-lab.mjs";
import { fixture, prepare, day, employee } from "./fixture-5G4.mjs";

const schema = readFileSync(new URL("../docs/fase-5G.3.sql", import.meta.url), "utf8");
const source = fixture(), original = structuredClone(source);
const plan = prepare(source);
assert.deepEqual(Object.values(plan).map(rows => rows.length), [37, 48, 3, 3]);
assert(!JSON.stringify(plan).includes("TIDAK-DIIMPOR"));
assert.equal(plan.profil[2][1].wrapColor, 0x630042);
assert.deepEqual(plan.reservasi.map(r => r[5]?.length ?? 0), [48, 48, 0]);
for (const change of [
  s => s.meja.splice(0, 3),
  s => s.meja[1].lantai = 2,
  s => s.pegawai[0].pegawai_id = s.pegawai[1].pegawai_id,
  s => s.pegawai[0].pegawai_id = 1,
  s => s.pegawai[0].avatar = "{",
  s => s.pegawai[0].avatar = JSON.stringify({ note: { text: "a".repeat(49), desk: "ipds-6", day } }),
  s => s.reservasi[0].jam = "08:00:00",
  s => s.reservasi[5].tanggal = "2026-02-30",
  s => s.reservasi[5].pegawai_id = "tidak-ada",
  s => s.reservasi[5].meja = "tidak-ada",
]) {
  const bad = structuredClone(source);
  change(bad);
  assert.throws(() => prepare(bad));
}
const conflict = structuredClone(source);
conflict.reservasi.push({ ...conflict.reservasi[5], meja: "teknis-7" });
assert.throws(() => prepare(conflict), /Konflik baris 7,8,10/);
console.log("Validasi sumber, profil V1/V2, lima pengecualian dan 11 kasus penolakan lulus.");

async function transaction(db, job) {
  await db.query("BEGIN");
  try {
    const value = await job();
    await db.query("COMMIT");
    return value;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}
const rows = async (db, sql, values) => (await db.query({ text: sql, values, rowMode: "array" })).rows;
const scalar = async (db, sql, values) => (await rows(db, sql, values))[0][0];
const rejectCode = (promise, code) => assert.rejects(promise, err => err.code === code);

async function importBatch(db, batch) {
  const definitions = {
    pegawai: "pegawai_id,nama_tampil",
    meja: "meja_id,lantai,ruang,aktif",
    profil: "pegawai_id,avatar",
    reservasi: "referensi_impor,pegawai_id,meja_id,dipesan_pada,status,catatan",
  };
  return transaction(db, async () => {
    let added = 0;
    for (const [table, fields] of Object.entries(definitions)) {
      for (const values of batch[table]) {
        const marks = values.map((_, i) => "$" + (i + 1)).join(",");
        const result = await db.query("INSERT INTO sireja." + table + "(" + fields + ") VALUES (" +
          marks + ") ON CONFLICT DO NOTHING", values);
        added += result.rowCount;
      }
      // A conflict is safe to skip only if every field of this frozen export agrees.
      const [firstColumn] = fields.split(",");
      const actual = await rows(db, "SELECT " + fields + " FROM sireja." + table +
        " ORDER BY " + firstColumn + " COLLATE \"C\"");
      const expected = structuredClone(batch[table]).sort((a, b) => a[0] < b[0] ? -1 : 1);
      if (table === "reservasi") for (const r of expected) r[3] = new Date(r[3]);
      assert.deepEqual(actual, expected, "Rekonsiliasi gagal " + table);
    }
    assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.pegawai WHERE aktif"), 0);
    if (added) await db.query("INSERT INTO sireja.audit(korelasi_id,jenis,hasil) VALUES(gen_random_uuid(),'impor','berhasil')");
    return added;
  });
}

const at = day + "T08:30:00+07:00";
const insert = "INSERT INTO sireja.reservasi(pegawai_id,meja_id,permintaan_id,dipesan_pada) " +
  "VALUES($1,$2,$3,$4) RETURNING reservasi_id";
async function reserve(db, id, desk, key, time = at) {
  return transaction(db, async () => {
    const person = await db.query("SELECT 1 FROM sireja.pegawai WHERE pegawai_id=$1 AND aktif FOR UPDATE", [id]);
    const seat = await db.query("SELECT 1 FROM sireja.meja WHERE meja_id=$1 AND aktif FOR UPDATE", [desk]);
    assert(person.rowCount && seat.rowCount, "Pegawai atau meja nonaktif");
    const previous = await rows(db, "SELECT reservasi_id,meja_id,status FROM sireja.reservasi WHERE pegawai_id=$1 AND permintaan_id=$2", [id, key]);
    if (previous.length) {
      assert.equal(previous[0][1], desk, "Permintaan berbeda");
      return [previous[0][0], previous[0][2]];
    }
    const ref = await scalar(db, insert, [id, desk, key, time]);
    await db.query("INSERT INTO sireja.audit(korelasi_id,jenis,hasil,reservasi_id) VALUES($1,'pesan','berhasil',$2)", [key, ref]);
    return [ref, "aktif"];
  });
}

async function cancel(db, id, desk, ref) {
  return (await db.query("UPDATE sireja.reservasi SET status='batal',catatan=NULL,dibatalkan_pada=$1 " +
    "WHERE pegawai_id=$2 AND meja_id=$3 AND reservasi_id=$4 AND tanggal_wib=$5 AND status='aktif'",
    [day + "T10:00:00+07:00", id, desk, ref, day])).rowCount;
}

async function contention(connect, db) {
  const clients = [];
  // Connect in small groups before the common start, then send all bookings together.
  for (let i = 0; i < 37; i += 5)
    clients.push(...await Promise.all(Array.from({ length: Math.min(5, 37 - i) }, () => connect())));
  const outcomes = await Promise.allSettled(clients.map((c, i) =>
    reserve(c, employee(i), "tu-1", randomUUID(), "2026-12-26T07:00:00+07:00")));
  const failures = outcomes.filter(r => r.status === "rejected");
  for (const f of failures) assert.equal(f.reason.constraint, "satu_pegawai_per_meja", f.reason.message);
  assert.equal(failures.length, 36);
  const same = await Promise.allSettled(["tu-2", "tu-3"].map((desk, i) =>
    reserve(clients[i], employee(2), desk, randomUUID(), "2026-12-27T07:00:00+07:00")));
  assert.equal(same.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(same.find(r => r.status === "rejected").reason.constraint, "satu_meja_per_pegawai");
  await Promise.all(clients.map(c => c.end()));
  assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.audit WHERE jenis='pesan'"), 2);
  console.log("37 pemesan serentak, 1 berhasil, 36 konflik. Satu pegawai memesan dua meja, 1 berhasil.");
}

async function snapshot(db) {
  const result = {};
  for (const table of ["pegawai", "meja", "profil", "reservasi", "audit", "hak_akses", "identitas_sso"])
    result[table] = await rows(db, "SELECT to_jsonb(t) FROM sireja." + table + " t ORDER BY to_jsonb(t)::text");
  return result;
}

async function recovery(lab, db) {
  const ref = await scalar(db, "SELECT reservasi_id FROM sireja.reservasi WHERE meja_id='ipds-6' AND tanggal_wib=$1", [day]);
  const baseline = await snapshot(db);
  assert(!JSON.stringify(baseline).includes("TIDAK-DIIMPOR"));
  assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.sesi"), 1);
  lab.backup();
  // A small, fixed synthetic change journal. Keep original IDs and event times in both databases.
  const replacement = randomUUID(), request = randomUUID(), event = randomUUID();
  const time = day + "T10:05:00+07:00";
  const changes = [
    ["UPDATE sireja.reservasi SET status='batal', catatan=NULL, dibatalkan_pada=$1 WHERE reservasi_id=$2 AND status='aktif'", [time, ref]],
    ["INSERT INTO sireja.reservasi(reservasi_id,pegawai_id,meja_id,permintaan_id,dipesan_pada) VALUES ($1,'0001','ipds-6',$2,$3)", [replacement, request, time]],
    ["UPDATE sireja.profil SET versi=2,avatar=avatar || $1::jsonb,diperbarui_pada=$2 WHERE pegawai_id='0001' AND versi=1", [{ status: "Fokus Kerja" }, time]],
    ["UPDATE sireja.pegawai SET aktif=false WHERE pegawai_id='0002' AND aktif", []],
    ["DELETE FROM sireja.hak_akses WHERE pegawai_id='0002' AND peran='pegawai'", []],
    ...["batal", "pesan", "ubah_profil", "ubah_akses"].map((type, i) => [
      "INSERT INTO sireja.audit(terjadi_pada,korelasi_id,jenis,hasil,reservasi_id) VALUES($1,$2,$3,'berhasil',$4)",
      [time, event, type, [ref, replacement][i] ?? null],
    ]),
  ];
  const replay = (target, live) => transaction(target, async () => {
    for (const [sql, values] of changes) assert.equal((await target.query(sql, values)).rowCount, 1);
    if (live) assert.equal((await target.query("UPDATE sireja.sesi SET dicabut_pada=$1 WHERE pegawai_id='0002'", [time])).rowCount, 1);
  });
  await replay(db, true);
  const final = await snapshot(db);
  assert.notDeepEqual(baseline, final);
  lab.restore();
  const restored = await lab.connect("pulih");
  assert.deepEqual(await snapshot(restored), baseline);
  assert.equal(await scalar(restored, "SELECT count(*)::int FROM sireja.sesi"), 0);
  // A profile updated out of band must abort the entire replay, including the cancellation.
  await restored.query("UPDATE sireja.profil SET versi=3 WHERE pegawai_id='0001'");
  const unexpected = await snapshot(restored);
  await assert.rejects(replay(restored, false), { name: "AssertionError" });
  assert.deepEqual(await snapshot(restored), unexpected);
  await restored.query("UPDATE sireja.profil SET versi=1 WHERE pegawai_id='0001'");
  await replay(restored, false);
  assert.deepEqual(await snapshot(restored), final);
  await assert.rejects(replay(restored, false), { name: "AssertionError" });
  assert.deepEqual(await snapshot(restored), final);
  assert.equal(await cancel(restored, "0001", "ipds-6", ref), 0);
  assert.equal(await scalar(restored, "SELECT status FROM sireja.reservasi WHERE reservasi_id=$1", [replacement]), "aktif");
  await assert.rejects(reserve(restored, "0002", "tu-4", randomUUID()), /nonaktif/);
  console.log("pg_dump dan pg_restore lulus. Tujuh tabel cocok sebelum dan sesudah replay, nol sesi dipulihkan.");
}

await withLab(process.argv[2], async lab => {
  const db = await lab.connect();
  await db.query(schema);
  const broken = structuredClone(plan);
  broken.reservasi[2][2] = "bukan-meja";
  await rejectCode(importBatch(db, broken), "23503");
  assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.pegawai"), 0);
  assert.equal(await importBatch(db, plan), 91);
  const initial = await snapshot(db);
  assert.equal(await importBatch(db, plan), 0);
  const changed = structuredClone(plan);
  changed.profil[0][1].status = "Dinas Luar";
  await assert.rejects(importBatch(db, changed), /Rekonsiliasi gagal/);
  assert.deepEqual(await snapshot(db), initial);
  assert.deepEqual(source, original);
  assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.meja WHERE lantai=1"), 17);
  assert.equal(await scalar(db, "SELECT count(*)::int FROM sireja.meja WHERE lantai=2"), 31);
  console.log("Impor 37 pegawai, 48 meja, 3 profil, 3 reservasi. Impor ulang 0 tambahan. Rollback lulus.");

  await db.query("CREATE ROLE tamu_uji NOLOGIN");
  await db.query("SET ROLE tamu_uji");
  try {
    await rejectCode(db.query("SELECT * FROM sireja.pegawai"), "42501");
    await rejectCode(db.query("UPDATE sireja.reservasi SET status='batal' WHERE false"), "42501");
  } finally { await db.query("RESET ROLE"); }
  await assert.rejects(reserve(db, "0003", "tu-1", randomUUID()), /nonaktif/);
  await db.query("INSERT INTO sireja.identitas_sso SELECT 'https://sso.invalid',pegawai_id,pegawai_id FROM sireja.pegawai");
  await db.query("INSERT INTO sireja.hak_akses SELECT pegawai_id,'pegawai' FROM sireja.pegawai");
  await db.query("UPDATE sireja.pegawai SET aktif=true");
  await rejectCode(db.query("INSERT INTO sireja.identitas_sso VALUES ('https://sso.invalid','0001','0002')"), "23505");
  const session = "INSERT INTO sireja.sesi(sid_verifikasi,pegawai_id,mulai,aktivitas_terakhir,berakhir) " +
    "VALUES($1,'0002',$2,$2,$3)";
  await rejectCode(db.query(session, [Buffer.from("test"), at, day + "T16:30:01+07:00"]), "23514");
  await db.query(session, [Buffer.from("test"), at, day + "T16:30:00+07:00"]);
  await rejectCode(db.query("UPDATE sireja.profil SET avatar=$1 WHERE pegawai_id='0001'", [{ note: "uji" }]), "23514");
  await rejectCode(db.query("UPDATE sireja.reservasi SET catatan=$1 WHERE status='aktif'", ["a".repeat(49)]), "23514");
  await db.query("UPDATE sireja.meja SET aktif=false WHERE meja_id='tu-7'");
  await assert.rejects(reserve(db, "0004", "tu-7", randomUUID()), /nonaktif/);
  await contention(lab.connect, db);

  const beforeMidnight = "2026-12-25T16:59:59Z", afterMidnight = "2026-12-25T17:00:00Z";
  await db.query("BEGIN");
  for (const time of [beforeMidnight, afterMidnight])
    await db.query(insert, ["0003", "tu-6", randomUUID(), time]);
  assert.deepEqual(await rows(db, "SELECT tanggal_wib::text FROM sireja.reservasi WHERE meja_id='tu-6' ORDER BY 1"),
    [[day], ["2026-12-26"]]);
  await db.query("ROLLBACK");

  const lost = await lab.connect();
  await lost.query("BEGIN");
  await lost.query(insert, ["0003", "tu-6", randomUUID(), at]);
  await lost.end(); // Connection closed before commit.
  const key = randomUUID();
  const [first] = await reserve(db, "0003", "tu-6", key);
  assert.deepEqual(await reserve(db, "0003", "tu-6", key), [first, "aktif"]);
  await assert.rejects(reserve(db, "0003", "tu-5", key), /Permintaan berbeda/);
  assert.equal(await cancel(db, "0004", "tu-6", first), 0);
  assert.equal(await cancel(db, "0003", "tu-6", first), 1);
  const [next] = await reserve(db, "0003", "tu-6", randomUUID(), day + "T10:01:00+07:00");
  assert.notEqual(first, next);
  assert.equal(await cancel(db, "0003", "tu-6", first), 0);
  assert.deepEqual(await reserve(db, "0003", "tu-6", key), [first, "batal"]);
  console.log("Hak akses, batas sesi, WIB, koneksi tertutup, permintaan ulang dan pembatalan lama lulus.");
  await recovery(lab, db);
});
