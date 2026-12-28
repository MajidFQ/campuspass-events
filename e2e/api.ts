import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, type RequestListener, type Server } from "node:http";
import { createRequire } from "node:module";

const host = "127.0.0.1";
const port = 5207;
export const apiURL = `http://${host}:${port}/api`;

// Load the original Express app only after selecting a disposable SQLite database.
// Each Playwright worker has its own Node module cache and database.
export async function startApi() {
  if (!process.env.EXAM_PASSWORD) throw new Error("Set EXAM_PASSWORD in .env.local");
  process.env.DATABASE_PATH = ":memory:";
  process.env.SESSION_SECRET = randomUUID();
  const app: RequestListener = createRequire(__filename)("../backend/server.js");
  const server = createServer(app).listen(port, host);
  await once(server, "listening");
  return server;
}

export async function stopApi(server: Server) {
  if (!server.listening) return;
  server.close();
  await once(server, "close");
}
