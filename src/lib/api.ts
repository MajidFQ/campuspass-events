import "server-only";
import type { CampusEvent, Catalogue } from "./types";

export function apiFetch(path: string, init: RequestInit = {}) {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("API_BASE_URL is required");
  return fetch(base.replace(/\/$/, "") + path, { signal: AbortSignal.timeout(8000), ...init });
}

export async function listEvents(q = "", page = 1, limit = 6): Promise<Catalogue> {
  const params = new URLSearchParams({ q, page: String(page), limit: String(limit) });
  const response = await apiFetch("/v1/resources?" + params, { cache: "no-store" });
  if (!response.ok) throw new Error("The event catalogue is unavailable.");
  return response.json();
}

export async function eventDetail(id: string): Promise<CampusEvent | null> {
  if (!/^[1-9]\d*$/.test(id)) return null;
  const response = await apiFetch("/v1/resources/" + id, {
    next: { revalidate: 60, tags: ["event-" + id] },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Event details are unavailable.");
  return response.json();
}
