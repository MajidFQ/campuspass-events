const { get, put, BlobPreconditionFailedError } = require("@vercel/blob");
const openDatabase = require("./db");

const hosted = process.env.VERCEL === "1" && process.env.DATABASE_PATH !== ":memory:";
const local = hosted ? null : openDatabase();
const file = "campus.sqlite";

async function snapshot() {
  const read = () => get(file, { access: "private", useCache: false });
  let current = await read();
  if (!current) {
    // First launch only. A competing cold start may create the file first.
    const seed = openDatabase(":memory:");
    try {
      await put(file, seed.serialize(), { access: "private", allowOverwrite: false });
    } catch (error) {
      current = await read();
      if (!current) throw error;
    } finally {
      seed.close();
    }
    current ??= await read();
  }
  if (!current?.blob.etag) throw new Error("Missing database version");
  const data = Buffer.from(await new Response(current.stream).arrayBuffer());
  return { db: openDatabase(data), etag: current.blob.etag };
}

async function connect(req, res, next) {
  if (!hosted) {
    req.db = local;
    return next();
  }
  // Keep the cookie-based midterm administration and SSE routes local.
  if (!req.path.startsWith("/api/v1/") &&
      !(req.method === "GET" && req.path === "/api/reservations")) {
    return res.sendStatus(404);
  }
  try {
    Object.assign(req, await snapshot());
    res.once("close", () => req.db.close());
  } catch {
    return res.status(503).json({ error: "Event storage unavailable." });
  }
  next();
}

// Retry the complete SQLite transaction on a newer snapshot if another
// instance won the write. Never acknowledge a reservation before persistence.
async function write(req, operation) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = req.db.transaction(() => operation(req.db))();
    if (!hosted) return result;
    try {
      await put(file, req.db.serialize(), {
        access: "private", allowOverwrite: true, ifMatch: req.etag,
      });
      return result;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError)) throw error;
      const fresh = await snapshot();
      req.db.close();
      Object.assign(req, fresh);
    }
  }
  throw new Error("Concurrent update");
}

module.exports = { local, hosted, connect, write };
