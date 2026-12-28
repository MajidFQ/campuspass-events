import { getToken } from "next-auth/jwt";
import { type NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { apiFetch } from "./api";
import { requestContext } from "./logger";
import { correlationHeader } from "./correlation";
import type { Role } from "./types";

// Routes decide the allowed role and upstream path. Never accept either from the client.
export async function protectedApi(request: NextRequest, role: Role, path: string) {
  const { id, log } = requestContext(request);
  const token = await getToken({ req: request });
  if (!token?.accessToken) {
    log.warn({ status: 401 }, "Missing session");
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  if (token.role !== role) {
    log.warn({ status: 403 }, "Role denied by route handler");
    return NextResponse.json({ error: "You do not have permission." }, { status: 403 });
  }

  const write = request.method !== "GET";
  let body;
  if (write) {
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return NextResponse.json({ error: "Send a JSON request." }, { status: 415 });
    }
    body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 422 });
    }
  }
  log.info("Calling reservation API");
  try {
    const upstream = await apiFetch(path, {
      method: request.method,
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token.accessToken,
        "Content-Type": "application/json",
        [correlationHeader]: id,
      },
      body: write ? JSON.stringify(body) : undefined,
    });
    const result = await upstream.json();
    if (upstream.ok && write && role === "student") revalidateTag("event-" + body.event_id);
    log.info({ status: upstream.status }, "Reservation API responded");
    return NextResponse.json(result, {
      status: upstream.status,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    log.error("Reservation API unavailable");
    return NextResponse.json(
      { error: "The reservation service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
