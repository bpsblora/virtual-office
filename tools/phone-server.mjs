// Temporary, in-memory phone demo on one trusted private IPv4 address.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { isIPv4 } from "node:net";
import { networkInterfaces } from "node:os";

const host = process.argv[2] || "127.0.0.1";
const local = Object.values(networkInterfaces()).flat().some(item => item.address === host);
if (!local || !isIPv4(host) || !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
  throw Error("Pilih satu alamat Wi-Fi lokal PC yang tepercaya.");
const path = "/" + randomBytes(6).toString("base64url") + "/";
const html = execFileSync("python", ["-B", "-c",
  "import sys;sys.path.insert(0,'tools');from phone_demo import build;sys.stdout.buffer.write(build().encode())"],
  { maxBuffer: 8 * 1024 * 1024 });
const server = createServer((req, res) => {
  const [name, query] = req.url.split("?");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "geolocation=(), camera=(), microphone=()");
  res.setHeader("Content-Security-Policy", "connect-src 'self' data:; form-action 'none'; frame-ancestors 'none'");
  if (req.method === "GET" && name === path && query === "demo") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end(html);
  }
  if (req.method === "GET" && name === path + "measure" &&
      /^(ready|sample|rotate|stick|map|floor|editor|profile|error|search|zoom|book|cancel)-\d{1,5}x\d{1,5}-\d{1,7}$/.test(query)) {
    console.log("Uji", query);
    return res.writeHead(204).end();
  }
  res.writeHead(404).end();
});
server.listen(5317, host, () => console.log("http://" + host + ":5317" + path + "?demo"));
setTimeout(() => server.close(), 20 * 60 * 1000).unref();
