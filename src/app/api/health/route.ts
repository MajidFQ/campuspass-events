import { NextResponse, type NextRequest } from "next/server";
import { apiFetch } from "@/lib/api";
import { requestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const log = requestLogger(request);
  log.info("Checking event catalogue");
  let up = false;
  try {
    const response = await apiFetch("/v1/resources?limit=1", {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    up = response.ok && Array.isArray((await response.json()).data);
  } catch {
    up = false;
  }
  const status = up ? 200 : 503;
  const dependencies = { api: up ? "up" : "down" };
  log.info({ status, dependencies }, "Health check complete");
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
