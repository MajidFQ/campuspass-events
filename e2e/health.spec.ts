import { test, expect } from "@playwright/test";
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { startApi, stopApi } from "./api";

const run = promisify(execFile);
const serverLog = ".next/playwright-server.log";
const examId = "exam-FA23-BCS-045";

// The server log is private to this run. Capture only lines emitted during this probe.
async function probe(url: string, expected: 200 | 503, suppliedId?: string) {
  const args = suppliedId ? ["-H", "x-correlation-id: " + suppliedId] : [];
  args.push("--include", "--silent", "--show-error", "--max-time", "8", url);
  const offset = readFileSync(serverLog, "utf8").length;
  const { stdout } = await run("curl", args);
  const [headers, body] = stdout.trim().replaceAll("\r\n", "\n").split("\n\n");
  expect(headers).toMatch(new RegExp("^HTTP/\\S+ " + expected + " "));
  expect(headers).not.toMatch(/^(set-cookie|authorization):/im);
  const id = headers.match(/^x-correlation-id: (.+)$/im)?.[1];
  if (suppliedId) expect(id).toBe(suppliedId);
  else expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i);

  const result = JSON.parse(body);
  expect(result.status).toBe(expected === 200 ? "ok" : "unhealthy");
  expect(result.dependencies.api).toBe(expected === 200 ? "up" : "down");
  expect(result.uptime).toBeGreaterThan(0);
  expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);

  const readLines = () =>
    readFileSync(serverLog, "utf8").slice(offset).split("\n").filter(line => line.startsWith("{"));
  await expect.poll(() => readLines().length).toBeGreaterThanOrEqual(2);
  const lines = readLines();
  const records = lines.map(line => JSON.parse(line));
  for (const record of records) {
    expect(record).toMatchObject({ correlationId: id, method: "GET", path: "/api/health" });
  }
  expect(records[0].msg).toBe("Checking event catalogue");
  expect(records.at(-1)).toMatchObject({
    msg: "Health check complete",
    status: expected,
    dependencies: result.dependencies,
  });

  const command = ["curl", ...args.map(arg => arg.includes(" ") ? JSON.stringify(arg) : arg)].join(" ");
  const output = [command, headers, "", body, "", ...lines].join("\n");
  return { id, output };
}

test("health returns 200 and 503 with matching response and Pino IDs", async ({ baseURL }) => {
  const url = new URL("/api/health", baseURL).href;
  const api = await startApi();
  const forwarded: string[] = [];
  api.on("request", req => forwarded.push(String(req.headers["x-correlation-id"])));
  try {
    const supplied = await probe(url, 200, examId);
    const generated = await probe(url, 200);
    expect(forwarded).toEqual([examId, generated.id]);

    // Close only the listener this test created. Next.js stays up with the same configuration.
    await stopApi(api);
    const offline = await probe(url, 503);
    expect(offline.id).not.toBe(generated.id);

    if (process.env.npm_lifecycle_event === "evidence:logs") {
      const transcript = [supplied, generated, offline].map(item => item.output).join("\n\n");
      writeFileSync("evidence/logs.txt", transcript + "\n");
    }
  } finally {
    await stopApi(api);
  }
});
