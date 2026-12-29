const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

process.env.DATABASE_PATH = ":memory:";
process.env.SESSION_SECRET = randomUUID();
process.env.EXAM_PASSWORD = randomUUID();
const app = require("./server");
let server;
let base;

before(async () => {
  server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
  });
  base = "http://127.0.0.1:" + server.address().port + "/api";
});
after(() => server.close());

async function request(path, status, { token, body, method } = {}) {
  const response = await fetch(base + path, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  assert.equal(response.status, status, path);
  return data;
}

async function login(username) {
  const data = await request("/v1/auth/login", 200, {
    body: { username, password: process.env.EXAM_PASSWORD },
  });
  assert.ok(data.accessToken);
  assert.equal(data.user.role, username.slice(0, -1));
  return data.accessToken;
}

test("public catalogue, filtered counts, pagination and unknown IDs", async () => {
  const { data, meta } = await request("/v1/resources?q=workshop&page=2&limit=2", 200);
  assert.deepEqual(meta, { page: 2, limit: 2, total: 3, totalPages: 2 });
  assert.equal(data.length, 1);
  assert.match(data[0].title, /Workshop/);
  assert.deepEqual(await request("/v1/resources/" + data[0].id, 200), data[0]);
  await request("/v1/resources/missing", 404);
  await request("/v1/resources?limit=0", 422);
});

test("real auth, atomic seat allocation, ownership and forward-only staff changes", async () => {
  await request("/v1/auth/login", 401, {
    body: { username: "student1", password: "" },
  });
  const student = await login("student1");
  const staff = await login("staff1");
  const mine = "/v1/bookings/mine";
  await request(mine, 401);
  await request(mine, 403, { token: staff });
  await request("/reservations", 403, { token: student });
  assert.deepEqual(await request(mine, 200, { token: student }), []);
  const detail = () => request("/v1/resources/1", 200);
  const initial = (await detail()).available_seats;
  const create = (seats, status, token = student) =>
    request("/v1/bookings", status, { token, body: { event_id: 1, seats } });
  await create(1, 403, staff);
  await create(0, 422);
  const { reservationId } = await create(initial, 201);
  assert.equal((await create(1, 409)).error, "No seats left");
  assert.equal((await detail()).available_seats, 0);
  const rows = await request(mine, 200, { token: student });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, reservationId);

  // Add a second student only to this disposable database.
  const db = require("./storage").local;
  db.prepare(
    `INSERT INTO users(name,email,password_hash,role)
    SELECT 'Student Two','student2@cui.edu',password_hash,role FROM users WHERE email='student1@cui.edu'`,
  ).run();
  const other = await login("student2");
  assert.deepEqual(await request(mine, 200, { token: other }), []);
  await request("/reservations/" + reservationId + "/cancel", 403, {
    token: other,
    method: "POST",
  });

  const list = await request("/reservations", 200, { token: staff });
  assert.equal(list[0].status, "pending");
  const change = (status, code, token = staff) =>
    request("/v1/bookings/" + reservationId + "/status", code, {
      token,
      method: "PATCH",
      body: { status },
    });
  await change("confirmed", 403, student);
  await change("completed", 422);
  await change("confirmed", 200);
  await change("pending", 422);
  await change("cancelled", 200);
  await change("confirmed", 422);
  assert.equal((await detail()).available_seats, initial);
});
