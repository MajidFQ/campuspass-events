const express = require("express"),
  session = require("express-session"),
  { local: db, hosted, connect, write } = require("./storage");
const { authenticate, issueToken, roles, secret } = require("./auth");
const app = express(),
  PORT = process.env.PORT || 5000;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(connect);
if (!hosted) app.use(
  session({
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" },
  }),
);

let cache = { data: null, until: 0 };
const clearCache = () => {
  cache = { data: null, until: 0 };
};
function catalog(database) {
  if (hosted) return database.prepare("SELECT * FROM events ORDER BY event_date").all();
  if (!cache.data || Date.now() > cache.until) {
    cache.data = db.prepare("SELECT * FROM events ORDER BY event_date").all();
    cache.until = Date.now() + 20000;
  }
  return cache.data;
}
const clients = new Set();
function publish(name, data, target = null) {
  for (const c of clients)
    if (target === null || c.userId === target)
      c.res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
}
function login(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Please log in." });
  next();
}

app.post("/api/auth/login", (req, res) => {
  const user = authenticate(req.db, req.body.email, req.body.password);
  if (!user) return res.status(401).json({ error: "Invalid email or password." });
  req.session.user = user;
  res.json({ user });
});

app.post("/api/v1/auth/login", issueToken);
app.get("/api/v1/resources", (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 6);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    typeof (req.query.q ?? "") !== "string"
  ) {
    return res.status(422).json({ error: "Enter a positive page and a limit from 1 to 100." });
  }
  const q = (req.query.q || "").trim().toLowerCase();
  const matches = catalog(req.db).filter(
    (e) => e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q),
  );
  const total = matches.length;
  res.json({
    data: matches.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});
app.get("/api/v1/resources/:id", (req, res) => {
  const event = catalog(req.db).find((e) => String(e.id) === req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found." });
  res.json(event);
});

app.get("/api/auth/me", (req, res) => res.json({ user: req.session.user || null }));
app.post("/api/auth/logout", login, (req, res) =>
  req.session.destroy(() => res.json({ message: "Logged out." })),
);

app.get("/api/events", login, (req, res) => res.json(catalog(req.db)));
app.post("/api/events", roles("staff", "admin"), (req, res) => {
  const { title, description = "", event_date } = req.body,
    seats = Number(req.body.total_seats);
  if (!title || !event_date || !Number.isInteger(seats) || seats < 1)
    return res.status(400).json({ error: "Enter title, date and valid seat capacity." });
  const r = db
    .prepare(
      "INSERT INTO events(title,description,event_date,total_seats,available_seats,created_at) VALUES(?,?,?,?,?,?)",
    )
    .run(title.trim(), description.trim(), event_date, seats, seats, new Date().toISOString());
  clearCache();
  publish("seats:changed", {
    eventId: r.lastInsertRowid,
    availableSeats: seats,
  });
  res.status(201).json({ message: "Event created." });
});
app.put("/api/events/:id", roles("staff", "admin"), (req, res) => {
  const id = +req.params.id,
    e = db.prepare("SELECT * FROM events WHERE id=?").get(id);
  if (!e) return res.status(404).json({ error: "Event not found." });
  const { title, description = "", event_date } = req.body,
    seats = Number(req.body.total_seats),
    booked = e.total_seats - e.available_seats;
  if (!title || !event_date || !Number.isInteger(seats) || seats < Math.max(1, booked))
    return res.status(400).json({ error: `Capacity must be at least ${booked} reserved seats.` });
  const available = seats - booked;
  db.prepare(
    "UPDATE events SET title=?,description=?,event_date=?,total_seats=?,available_seats=? WHERE id=?",
  ).run(title.trim(), description.trim(), event_date, seats, available, id);
  clearCache();
  publish("seats:changed", { eventId: id, availableSeats: available });
  res.json({ message: "Event updated." });
});
app.delete("/api/events/:id", roles("staff", "admin"), (req, res) => {
  const id = +req.params.id,
    e = db.prepare("SELECT * FROM events WHERE id=?").get(id);
  if (!e) return res.status(404).json({ error: "Event not found." });
  const active = db
    .prepare(
      "SELECT COUNT(*) n FROM reservations WHERE event_id=? AND status IN ('pending','confirmed')",
    )
    .get(id).n;
  if (active)
    return res.status(409).json({
      error: "This event has active reservations. Cancel them before deleting.",
    });
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM reservations WHERE event_id=?").run(id);
    db.prepare("DELETE FROM events WHERE id=?").run(id);
  });
  tx();
  clearCache();
  publish("seats:changed", { eventId: id, deleted: true });
  res.json({ message: "Event deleted." });
});

// Booking transaction ensures the seat count cannot be oversold.
app.post(["/api/reservations", "/api/v1/bookings"], roles("student"), async (req, res) => {
  const eventId = Number(req.body.event_id),
    seats = Number(req.body.seats);
  const versioned = req.path.startsWith("/api/v1/");
  if (
    (versioned && (typeof req.body.event_id !== "number" || typeof req.body.seats !== "number")) ||
    !Number.isSafeInteger(eventId) ||
    eventId < 1 ||
    !Number.isSafeInteger(seats) ||
    seats < 1
  )
    return res.status(versioned ? 422 : 400).json({ error: "Invalid event or seat count." });
  try {
    const result = await write(req, (db) => {
      const e = db.prepare("SELECT * FROM events WHERE id=?").get(eventId);
      if (!e) {
        const x = new Error("Event not found.");
        x.status = 404;
        throw x;
      }
      if (e.available_seats < seats) {
        const x = new Error("No seats left");
        x.status = 409;
        throw x;
      }
      db.prepare("UPDATE events SET available_seats=available_seats-? WHERE id=?").run(
        seats,
        eventId,
      );
      const r = db
        .prepare(
          "INSERT INTO reservations(user_id,event_id,seats,status,created_at) VALUES(?,?,?,'pending',?)",
        )
        .run(req.user.id, eventId, seats, new Date().toISOString());
      return { id: r.lastInsertRowid, available: e.available_seats - seats };
    });
    clearCache();
    publish("seats:changed", { eventId, availableSeats: result.available });
    publish("reservation:updated", { reservationId: result.id, status: "pending" }, req.user.id);
    res.status(201).json({
      message: "Reservation created. Waiting for staff approval.",
      reservationId: result.id,
    });
  } catch (e) {
    return writeError(res, e);
  }
});
app.get(["/api/reservations/mine", "/api/v1/bookings/mine"], roles("student"), (req, res) =>
  res.json(
    req.db
      .prepare(
        "SELECT r.*,e.title event_title,e.event_date FROM reservations r JOIN events e ON e.id=r.event_id WHERE r.user_id=? ORDER BY r.created_at DESC",
      )
      .all(req.user.id),
  ),
);
app.get("/api/reservations", roles("staff", "admin"), (req, res) => {
  const id = req.query.event_id ? Number(req.query.event_id) : null;
  const sql = `SELECT r.*,u.name student_name,u.email,e.title event_title,e.event_date FROM reservations r JOIN users u ON u.id=r.user_id JOIN events e ON e.id=r.event_id ${id ? "WHERE r.event_id=?" : ""} ORDER BY r.created_at DESC`;
  res.json(id ? req.db.prepare(sql).all(id) : req.db.prepare(sql).all());
});
app.get("/api/events/:id/reservations", roles("staff", "admin"), (req, res) =>
  res.json(
    req.db
      .prepare(
        "SELECT r.*,u.name student_name,u.email,e.title event_title FROM reservations r JOIN users u ON u.id=r.user_id JOIN events e ON e.id=r.event_id WHERE r.event_id=? ORDER BY r.created_at DESC",
      )
      .all(+req.params.id),
  ),
);

function cancel(id, user, res) {
  const r = db.prepare("SELECT * FROM reservations WHERE id=?").get(id);
  if (!r) return res.status(404).json({ error: "Reservation not found." });
  if (user.role === "student" && r.user_id !== user.id)
    return res.status(403).json({ error: "You can only cancel your own reservations." });
  if (!["pending", "confirmed"].includes(r.status))
    return res.status(400).json({
      error: "Only pending or confirmed reservations can be cancelled.",
    });
  db.transaction(() => {
    db.prepare("UPDATE reservations SET status='cancelled' WHERE id=?").run(id);
    db.prepare("UPDATE events SET available_seats=available_seats+? WHERE id=?").run(
      r.seats,
      r.event_id,
    );
  })();
  clearCache();
  publish("seats:changed", { eventId: r.event_id });
  publish("reservation:updated", { reservationId: id, status: "cancelled" }, r.user_id);
  res.json({ message: "Reservation cancelled and seats released." });
}
app.post("/api/reservations/:id/cancel", roles("student", "staff", "admin"), (req, res) =>
  cancel(+req.params.id, req.user, res),
);
app.patch("/api/reservations/:id/status", roles("staff", "admin"), updateStatus);
app.patch("/api/v1/bookings/:id/status", roles("staff"), updateStatus);
function writeError(res, error) {
  if ([400, 404, 409, 422].includes(error.status)) {
    return res.status(error.status).json({ error: error.message });
  }
  res.req.log?.error({ type: error.constructor.name, code: error.code }, "Reservation write failed");
  return res.status(503).json({ error: "Could not save the reservation. Please try again." });
}

async function updateStatus(req, res) {
  const id = +req.params.id;
  const { status } = req.body;
  const allowed = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };
  try {
    const r = await write(req, (db) => {
      const row = db.prepare("SELECT * FROM reservations WHERE id=?").get(id);
      if (!row) throw Object.assign(new Error("Reservation not found."), { status: 404 });
      if (!allowed[row.status].includes(status)) {
        throw Object.assign(new Error("That status transition is not allowed."), {
          status: req.path.startsWith("/api/v1/") ? 422 : 400,
        });
      }
      if (status === "cancelled") {
        db.prepare("UPDATE events SET available_seats=available_seats+? WHERE id=?")
          .run(row.seats, row.event_id);
      }
      db.prepare("UPDATE reservations SET status=? WHERE id=?").run(status, id);
      return row;
    });
    if (status === "cancelled") {
      clearCache();
      publish("seats:changed", { eventId: r.event_id });
    }
    publish("reservation:updated", { reservationId: id, status }, r.user_id);
    res.json({ message: `Reservation marked ${status}.` });
  } catch (error) {
    writeError(res, error);
  }
}

app.get("/api/stream", login, (req, res) => {
  res.set({
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();
  res.write("event: connected\ndata: {}\n\n");
  const c = { res, userId: req.session.user.id };
  clients.add(c);
  const timer = setInterval(() => res.write(": keep-alive\n\n"), 20000);
  req.on("close", () => {
    clearInterval(timer);
    clients.delete(c);
  });
});
if (!hosted && require.main === module)
  app.listen(PORT, () => console.log("Campus events API listening on port " + PORT));
module.exports = app;
