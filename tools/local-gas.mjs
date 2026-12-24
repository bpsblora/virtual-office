// Run the trusted local Code.gs with in-memory substitutes for the Google services it uses.
// No spreadsheet, employee records, HTTP server or Google credentials are needed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { today } from "../js/network/repository.js";

export function localGas(source, { time = "09:00:00", properties = {} } = {}) {
  const day = today();
  const cache = new Map();
  let locked = false;
  const tables = {
    pegawai: [
      ["token", "nama", "avatar", "pegawai_id"],
      ["contoh-a", "Pegawai Uji", "", "pegawai-a"],
      ["contoh-b", "Pegawai Uji", "", "pegawai-b"],
    ],
    meja: [["id", "lantai", "ruang", "aktif"]],
    reservasi: [["tanggal", "jam", "meja", "nama", "status", "pegawai_id"]],
  };

  function getSheetByName(name) {
    const rows = tables[name];
    if (!rows) return null;
    return {
      getLastRow: () => rows.length,
      getLastColumn: () => rows[0].length,
      getRange(row, col, height = 1, width = 1) {
        const y = row - 1, x = col - 1;
        return {
          getValue: () => rows[y][x],
          getValues: () => rows.slice(y, y + height).map((r) => r.slice(x, x + width)),
          setValue(value) {
            assert(locked);
            assert((name === "pegawai" && col === 3) || (name === "reservasi" && col === 5));
            assert(row > 1 && row <= rows.length);
            rows[y][x] = value;
          },
        };
      },
      appendRow(values) {
        assert(locked);
        assert.equal(name, "reservasi");
        assert.equal(values.length, rows[0].length);
        rows.push(Array.from(values));
      },
    };
  }

  const services = {
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (key) => properties[key] ?? null }),
    },
    SpreadsheetApp: { getActive: () => ({ getSheetByName }), flush() {} },
    Utilities: {
      formatDate(_date, zone, pattern) {
        assert.equal(zone, "Asia/Jakarta");
        // Keep tests independent of real office hours.
        const formats = { "yyyy-MM-dd": day, H: String(Number(time.slice(0, 2))), "HH:mm:ss": time };
        assert(Object.hasOwn(formats, pattern));
        return formats[pattern];
      },
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() { assert(!locked); locked = true; },
        releaseLock() { assert(locked); locked = false; },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (key) => cache.get(key) ?? null,
        put: (key, value) => cache.set(key, value),
        remove: (key) => cache.delete(key),
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text) => ({
        setMimeType(type) { assert.equal(type, "application/json"); return text; },
      }),
    },
  };
  // Synthetic office at (0, 0) in this process only. Leave the distance calculation intact.
  const api = runInNewContext(
    source + "\nCFG.KLAT = 0; CFG.KLNG = 0; ({ doGet, doPost, daftarMejaAwal });",
    services, { filename: "Code.gs", timeout: 3000 },
  );
  for (const row of api.daftarMejaAwal()) tables.meja.push(Array.from(row));
  const ids = JSON.parse(readFileSync(new URL("../tests/fixtures/desk-ids.json", import.meta.url)));
  for (const floor of [1, 2]) {
    const desks = tables.meja.slice(1).filter((r) => r[1] === floor && r[3] === true);
    assert.deepEqual(desks.map((r) => r[0]).sort(), ids[floor]);
  }
  assert.equal(tables.meja.length, 49);

  function request(method, body) {
    assert(["GET", "POST"].includes(method));
    const text = method === "POST" ? api.doPost({ postData: { contents: body } }) : api.doGet();
    assert(!locked, "Kunci belum dilepas.");
    return JSON.parse(text);
  }
  return { tables, request, day };
}
