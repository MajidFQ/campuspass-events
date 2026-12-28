import "server-only";
import pino from "pino";
import type { NextRequest } from "next/server";

const logger = pino({ base: undefined });

export function requestLogger(request: NextRequest) {
  return logger.child({
    correlationId: request.headers.get("x-correlation-id") || crypto.randomUUID(),
    method: request.method,
    path: request.nextUrl.pathname,
  });
}
