import "server-only";
import { headers } from "next/headers";
import type { NextRequest } from "next/server";
import pino from "pino";
import { correlationId } from "./correlation";

const logger = pino({
  base: undefined,
  redact: {
    paths: ["password", "accessToken", "authorization", "cookie", "headers", "body", "req", "res"],
    remove: true,
  },
});

export function requestContext(request: NextRequest) {
  const id = correlationId(request.headers);
  const log = logger.child({
    correlationId: id,
    method: request.method,
    path: request.nextUrl.pathname,
  });
  return { id, log };
}

// NextAuth can pass sensitive metadata to its logger. Keep only a fixed message
// and resolve the current request ID at call time, including for concurrent logins.
export const authLogger = {
  async error() {
    logger.error({ correlationId: correlationId(await headers()) }, "Authentication error");
  },
  async warn() {
    logger.warn({ correlationId: correlationId(await headers()) }, "Authentication warning");
  },
};
