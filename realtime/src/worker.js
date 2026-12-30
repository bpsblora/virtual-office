import { DurableObject } from "cloudflare:workers";

const mode = "local-demo";
const schema = 1;

// One fixed object for the synthetic office. The client cannot select or create rooms.
export class OfficeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS metadata (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL)");
    sql.exec("INSERT INTO metadata (id, version) VALUES (1, ?) ON CONFLICT (id) DO NOTHING", schema);
  }

  checkStorage() {
    return this.ctx.storage.sql.exec("SELECT version FROM metadata WHERE id = 1").one().version;
  }
}

function reply(status, body, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (env.SIREJA_MODE !== mode || !["127.0.0.1", "localhost"].includes(url.hostname))
      return reply(403, { error: "local_only" });
    if (url.pathname !== "/health" && url.pathname !== "/ready")
      return reply(404, { error: "not_found" });
    if (request.method !== "GET")
      return reply(405, { error: "method_not_allowed" }, { Allow: "GET" });
    if (url.search || request.headers.has("Upgrade") || request.headers.has("Authorization"))
      return reply(400, { error: "invalid_probe" });
    if (url.pathname === "/health") return reply(200, { mode, status: "ok" });

    try {
      const room = env.OFFICE.getByName("sireja-local-demo");
      if (await room.checkStorage() === schema) {
        return reply(200, { mode, status: "ready", schema });
      }
    } catch {
      // Binding and storage errors must not expose runtime details.
    }
    return reply(503, { mode, status: "unavailable" });
  },
};
