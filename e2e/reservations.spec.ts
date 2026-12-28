import { expect, test, type Page } from "@playwright/test";
import type { IncomingMessage, Server } from "node:http";
import { startApi, stopApi } from "./api";

let api: Server;
test.beforeAll(async () => {
  api = await startApi();
});
test.afterAll(async () => {
  if (api) await stopApi(api);
});

async function login(page: Page, username: string) {
  if (!process.env.EXAM_PASSWORD) throw new Error("Set EXAM_PASSWORD in .env.local");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(process.env.EXAM_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("guest redirect, search, pagination, details and custom 404", async ({ page }) => {
  const redirect = await page.request.get("/dashboard", { maxRedirects: 0 });
  expect(redirect.status()).toBe(307);
  expect(new URL(redirect.headers().location).pathname).toBe("/login");
  await page.goto("/resources");
  await expect(page.getByText("Robotics Workshop")).toHaveCount(0);
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText("Robotics Workshop")).toBeVisible();
  await page.getByRole("searchbox").fill("robotics");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Robotics Workshop")).toBeVisible();
  await expect(page).toHaveURL(/resources\?q=robotics$/);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(1);
  await page.getByText("Robotics Workshop").click();
  await expect(page.getByRole("heading", { name: "Robotics Workshop" })).toBeVisible();
  const missing = await page.goto("/resources/99999999");
  expect(missing?.status()).toBe(404);
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.locator("footer")).toContainText("FA23-BCS-045");
});

test("student1 signs in, books seats and rolls back a 409 conflict", async ({ page }) => {
  expect((await page.request.get("/api/bookings/mine")).status()).toBe(401);
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/login");
  // Interrupt a single network request, then retry against the real server.
  let disconnect!: () => void;
  const loading = new Promise<void>((resolve) => {
    disconnect = resolve;
  });
  await page.route(
    "**/api/bookings/mine",
    async (route) => {
      await loading;
      await route.abort("connectionfailed");
    },
    { times: 1 },
  );
  await login(page, "student1");
  await expect(page).toHaveURL("/dashboard");
  try {
    await expect(page.getByText("Loading reservations…")).toBeVisible();
  } finally {
    disconnect();
  }
  await expect(page.getByText(/Couldn’t reach the service/)).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  const rows = page.getByRole("list", { name: "Reservations" }).getByRole("listitem");
  const existing = await page.request.get("/api/bookings/mine");
  expect(existing.ok()).toBe(true);
  const before = (await existing.json()).length;
  if (before === 0) await expect(page.getByText("No reservations yet")).toBeVisible();
  else await expect(rows).toHaveCount(before);
  const session = await (await page.request.get("/api/auth/session")).json();
  expect(session.user.role).toEqual("student");
  expect(JSON.stringify(session)).not.toContain("accessToken");
  const event = "Web Development Workshop";
  await page.getByRole("combobox").selectOption({ label: event });
  const availability = page.locator("form").getByText(/seats left$/);
  const available = parseInt(await availability.innerText(), 10);
  expect(available).toBeGreaterThanOrEqual(2);
  const seats = page.getByRole("spinbutton");
  const submit = page.getByRole("button", { name: "Reserve seats" });

  // Hold the outgoing POST until the temporary row is visible, then let it reach Express.
  async function reserve(count: number, status: number) {
    const priorCount = await rows.count();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      "**/api/bookings",
      async (route) => {
        await pending;
        await route.continue();
      },
      { times: 1 },
    );
    await seats.fill(String(count));
    const response = page.waitForResponse((res) => res.url().endsWith("/api/bookings"));
    await submit.click();
    try {
      await expect(rows).toHaveCount(priorCount + 1);
      await expect(rows.first()).toContainText("Saving…");
      await expect(rows.first()).toContainText(count + " seats");
    } finally {
      release();
    }
    const result = await response;
    expect(result.status()).toBe(status);
    await expect(page.getByText("Saving…")).toHaveCount(0);
    return result.json();
  }

  const created = await reserve(2, 201);
  const saved = rows.filter({
    has: page.getByText("Reservation #" + created.reservationId, { exact: true }),
  });
  await expect(rows).toHaveCount(before + 1);
  await expect(saved).toContainText(event);
  await expect(availability).toHaveText(new RegExp("^" + (available - 2) + " of "));
  const conflict = await reserve(available - 1, 409);
  expect(conflict.error).toBe("No seats left");
  await expect(page.locator("form").getByText(conflict.error, { exact: true })).toBeVisible();
  await expect(rows).toHaveCount(before + 1);
  await expect(saved).toContainText("2 seats");
  await page.reload();
  await expect(saved).toContainText(event);

  expect(
    (await page.request.post("/api/bookings", { data: { event_id: 1, seats: 0 } })).status(),
  ).toBe(422);
  // Calling the handlers directly skips the /staff page guard. Neither forbidden
  // request should reach the Express list or status endpoint.
  const forwarded: string[] = [];
  function observe(req: IncomingMessage) {
    if (req.url === "/api/reservations" || req.method === "PATCH") forwarded.push(req.url ?? "");
  }
  api.on("request", observe);
  try {
    const list = await page.request.get("/api/staff/reservations");
    const change = await page.request.patch(`/api/staff/reservations/${created.reservationId}/status`, {
      data: { status: "confirmed" },
    });
    expect([list.status(), change.status()]).toEqual([403, 403]);
    expect(forwarded).toEqual([]);
  } finally {
    api.off("request", observe);
  }
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("staff can only move a reservation forward", async ({ page }) => {
  await page.goto("/resources/2");
  await page.getByRole("link", { name: "Reserve seats" }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await login(page, "student1");
  const create = page.waitForResponse((res) => res.url().endsWith("/api/bookings"));
  await page.getByRole("button", { name: "Reserve seats" }).click();
  const created = await create;
  expect(created.status()).toBe(201);
  const { reservationId } = await created.json();
  await expect(page.getByText("Reservation created.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await login(page, "staff1");
  await expect(page).toHaveURL("/staff");
  const row = page.getByRole("listitem").filter({
    has: page.getByText(new RegExp("Reservation #" + reservationId + "$")),
  });
  await expect(row).toContainText("AI in Everyday Life");
  await row.getByRole("button", { name: "Confirm" }).click();
  await expect(row.getByText("confirmed", { exact: true })).toBeVisible();
  const backwards = await page.request.patch(`/api/staff/reservations/${reservationId}/status`, {
    data: { status: "pending" },
  });
  expect(backwards.status()).toBe(422);
  await row.getByRole("button", { name: "Complete" }).click();
  await expect(row.getByText("completed", { exact: true })).toBeVisible();
  await expect(row.getByRole("button")).toHaveCount(0);
  expect(
    (await page.request.post("/api/bookings", { data: { event_id: 1, seats: 1 } })).status(),
  ).toBe(403);
});
