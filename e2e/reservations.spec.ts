import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, username: string) {
  if (!process.env.EXAM_PASSWORD) throw new Error("Set EXAM_PASSWORD in .env.local");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(process.env.EXAM_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("public search, pagination, details and custom 404", async ({ page }) => {
  await page.goto("/resources");
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("searchbox").fill("robotics");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Robotics Workshop")).toBeVisible();
  await expect(page.getByText("Web Development Workshop")).toHaveCount(0);
  await page.getByText("Robotics Workshop").click();
  await expect(page.getByRole("heading", { name: "Robotics Workshop" })).toBeVisible();
  const missing = await page.goto("/resources/99999999");
  expect(missing?.status()).toBe(404);
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.locator("footer")).toContainText("FA23-BCS-045");
});

test("student reserves seats, sees optimistic rows and rolls back the actual 409", async ({
  page,
}) => {
  expect((await page.request.get("/api/bookings/mine")).status()).toBe(401);
  await page.goto("/resources/1");
  await page.getByRole("link", { name: "Reserve seats" }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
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
  await expect(page).toHaveURL(/\/dashboard\?event=1/);
  try {
    await expect(page.getByText("Loading reservations…")).toBeVisible();
  } finally {
    disconnect();
  }
  await expect(page.getByText(/Couldn’t reach the service/)).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("No reservations yet")).toBeVisible();
  const session = await (await page.request.get("/api/auth/session")).json();
  expect(session.user.role).toEqual("student");
  expect(JSON.stringify(session)).not.toContain("accessToken");
  const seats = page.getByRole("spinbutton");
  const submit = page.getByRole("button", { name: "Reserve seats" });
  const rows = page.getByRole("list", { name: "Reservations" }).getByRole("listitem");

  // Hold the real upstream response until the optimistic UI has been observed.
  // No status, body or booking is manufactured by the test.
  async function reserve(count: number, status: number) {
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      "**/api/bookings",
      async (route) => {
        const response = await route.fetch();
        await pending;
        await route.fulfill({ response });
      },
      { times: 1 },
    );
    await seats.fill(String(count));
    const response = page.waitForResponse((res) => res.url().endsWith("/api/bookings"));
    await submit.click();
    try {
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
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Reservation #" + created.reservationId);
  await expect(rows.first()).toContainText("Web Development Workshop");
  await expect(page.getByText("28 of 30 seats left")).toBeVisible();
  const conflict = await reserve(29, 409);
  expect(conflict.error).toBe("No seats left");
  await expect(page.locator("form").getByText(conflict.error, { exact: true })).toBeVisible();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("2 seats");
  await page.reload();
  await expect(rows.first()).toContainText("Reservation #" + created.reservationId);

  expect(
    (await page.request.post("/api/bookings", { data: { event_id: 1, seats: 0 } })).status(),
  ).toBe(422);
  expect((await page.request.get("/api/staff/reservations")).status()).toBe(403);
  expect(
    (
      await page.request.patch("/api/staff/reservations/1/status", {
        data: { status: "confirmed" },
      })
    ).status(),
  ).toBe(403);
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("staff confirm and complete a real reservation but cannot move it backwards", async ({
  page,
}) => {
  await page.goto("/dashboard?event=2");
  await login(page, "student1");
  await page.getByRole("button", { name: "Reserve seats" }).click();
  await expect(page.getByText("Reservation created.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/staff");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await login(page, "staff1");
  await expect(page).toHaveURL("/staff");
  const row = page.getByRole("listitem").filter({ hasText: "AI in Everyday Life" }).first();
  await row.getByRole("button", { name: "Confirm" }).click();
  await expect(row.getByText("confirmed", { exact: true })).toBeVisible();
  const id = (await row.innerText()).match(/Reservation #(\d+)/)?.[1];
  const backwards = await page.request.patch("/api/staff/reservations/" + id + "/status", {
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
