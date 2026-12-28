// This module also runs in Edge middleware. Keep Node-only logging in the handlers.
export const correlationHeader = "x-correlation-id";

export function correlationId(headers: Pick<Headers, "get">) {
  return headers.get(correlationHeader) || crypto.randomUUID();
}
