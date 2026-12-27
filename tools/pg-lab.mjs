// Own a fresh, short-lived cluster. Never accept a database URL or reuse PGDATA.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const host = "127.0.0.1";
async function freePort() {
  const socket = createServer();
  await new Promise((ok, fail) => socket.once("error", fail).listen(0, host, ok));
  const port = socket.address().port;
  await new Promise(ok => socket.close(ok));
  return port;
}

export async function withLab(binDir, inspect) {
  assert(binDir, "Masukkan direktori bin PostgreSQL lokal.");
  const { Client } = createRequire(import.meta.url)("pg");
  const bin = resolve(binDir);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^PG/i.test(k)));
  const port = await freePort();
  const parent = realpathSync(tmpdir());
  const folder = mkdtempSync(join(parent, "sireja-5g4-"));
  const data = join(folder, "data"), pw = join(folder, "init.txt"), log = join(folder, "server.log");
  const password = randomBytes(32).toString("hex"), user = "lab_owner";
  const run = (name, args, vars = env) => execFileSync(join(bin, name + (process.platform === "win32" ? ".exe" : "")),
    args, { windowsHide: true, env: vars, cwd: folder, encoding: "utf8", timeout: 90000,
      stdio: name === "pg_ctl" ? "ignore" : "pipe" });
  const clients = new Set();
  const connect = async (database = "uji") => {
    assert(["postgres", "uji", "pulih"].includes(database));
    const client = new Client({ host, port, database, user, password, ssl: false,
      connectionTimeoutMillis: 20000, statement_timeout: 30000, options: "-c timezone=UTC" });
    clients.add(client);
    client.once("end", () => clients.delete(client));
    await client.connect();
    const { rows } = await client.query("SHOW data_directory");
    assert.equal(realpathSync(rows[0].data_directory), realpathSync(data));
    return client;
  };
  const archive = join(folder, "snapshot.dump");
  const dbArgs = ["-h", host, "-p", String(port), "-U", user, "-w"];
  const dbEnv = { ...env, PGPASSWORD: password };
  let started = false;
  try {
    console.log(run("postgres", ["--version"]).trim());
    writeFileSync(pw, password + "\n", { mode: 0o600, flag: "wx" });
    run("initdb", ["-D", data, "-U", user, "--pwfile=" + pw, "--auth=scram-sha-256",
      "--no-locale", "--encoding=UTF8"]);
    rmSync(pw);
    run("pg_ctl", ["-D", data, "-w", "-l", log, "-o",
      "-h 127.0.0.1 -p " + port + " -c max_connections=60 -c shared_buffers=32MB -c unix_socket_directories=", "start"]);
    started = true;
    console.log("PostgreSQL sementara siap di loopback.");
    const admin = await connect("postgres");
    await admin.query("CREATE DATABASE uji");
    await admin.query("CREATE DATABASE pulih");
    await admin.end();
    await inspect({
      connect,
      backup: () => run("pg_dump", [...dbArgs, "--format=custom", "--exclude-table-data=sireja.sesi",
        "-f", archive, "uji"], dbEnv),
      restore: () => run("pg_restore", [...dbArgs, "-d", "pulih", "--single-transaction", archive], dbEnv),
    });
  } catch (error) {
    if (!started) {
      try { console.error(readFileSync(log, "utf8").slice(-1200)); } catch { /* initdb failed */ }
    }
    throw error;
  } finally {
    await Promise.allSettled([...clients].map(c => c.end()));
    if (started || existsSync(join(data, "postmaster.pid")))
      run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
    assert(!existsSync(join(data, "postmaster.pid")));
    // Only remove the temporary directory created above, never an existing cluster.
    const target = realpathSync(folder);
    assert(dirname(target) === parent && target === folder && basename(target).startsWith("sireja-5g4-"));
    rmSync(target, { recursive: true, maxRetries: 4, retryDelay: 250 });
    console.log("Lingkungan sementara ditutup dan dibersihkan.");
  }
}
