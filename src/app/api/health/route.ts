import { NextResponse, type NextRequest } from "next/server";
import { apiFetch } from "@/lib/api";
import { requestContext } from "@/lib/logger";
import { correlationHeader } from "@/lib/correlation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { id, log } = requestContext(request);
  const start = performance.now();
  log.info("Checking event catalogue");
  let up = false;
  try {
    const response = await apiFetch("/v1/resources?limit=1", {
      cache: "no-store",
      headers: { [correlationHeader]: id },
      redirect: "error",
      signal: AbortSignal.timeout(3000),
    });
    up = response.ok && Array.isArray((await response.json()).data);
  } catch {
    up = false;
  }
  const status = up ? 200 : 503;
  const dependencies = { api: up ? "up" : "down" };
  const durationMs = Math.round(performance.now() - start);
  log[up ? "info" : "warn"]({ status, dependencies, durationMs }, "Health check complete");
  return NextResponse.json(
    {
      status: up ? "ok" : "unhealthy",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      dependencies,
    },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
