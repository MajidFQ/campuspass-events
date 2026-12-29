const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const path = require("path");
module.exports = function openDatabase(source = process.env.DATABASE_PATH || path.join(__dirname, "campus.db")) {
  const db = new Database(source);
  if (!Buffer.isBuffer(source)) db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  if (Buffer.isBuffer(source)) return db;
  db.exec(`
  CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT '', event_date TEXT NOT NULL, total_seats INTEGER NOT NULL CHECK(total_seats>0), available_seats INTEGER NOT NULL CHECK(available_seats>=0), created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS reservations(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), event_id INTEGER NOT NULL REFERENCES events(id), seats INTEGER NOT NULL CHECK(seats>0), status TEXT NOT NULL, created_at TEXT NOT NULL);
  `);

  // Do not replace existing accounts or reseed reservations on restart.
  const addUser = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)");
  for (const [name, role] of [
    ["Student One", "student"],
    ["Staff One", "staff"],
  ]) {
    const email = role + "1@cui.edu";
    if (!db.prepare("SELECT id FROM users WHERE email=?").get(email)) {
      if (!process.env.EXAM_PASSWORD) throw new Error("Set EXAM_PASSWORD for the first API start.");
      addUser.run(name, email, bcrypt.hashSync(process.env.EXAM_PASSWORD, 10), role);
    }
  }

  if (!db.prepare("SELECT COUNT(*) n FROM events").get().n) {
    const add = db.prepare(
      "INSERT INTO events(title,description,event_date,total_seats,available_seats,created_at) VALUES(?,?,?,?,?,?)",
    );
    // Schedule the sample catalogue relative to the first launch.
    const events = [
      [
        "Web Development Workshop",
        "Build a responsive web page from scratch in a hands-on session. Bring a laptop and a code editor.",
        "10:00",
        30,
      ],
      [
        "AI in Everyday Life",
        "Explore how machine learning powers everyday tools, from recommendations to language translation.",
        "12:00",
        50,
      ],
      [
        "Tech Career Seminar",
        "Meet industry professionals and learn how to prepare for your first technical interview.",
        "14:00",
        40,
      ],
      [
        "Campus Photography Walk",
        "Practice framing, light and composition on a guided walk around campus. A phone camera is enough.",
        "16:00",
        20,
      ],
      [
        "Design Systems Workshop",
        "Turn a collection of screens into a reusable library of accessible components with the design society.",
        "11:00",
        24,
      ],
      [
        "Founders Forum",
        "Student founders share their first prototypes and the lessons they learned from customers.",
        "15:30",
        60,
      ],
      [
        "Open Mic Night",
        "Join the literary society for an evening of original poetry, stories and live performances.",
        "17:00",
        80,
      ],
      [
        "Robotics Workshop",
        "Work in small teams to assemble a sensor and program a robot to follow a line.",
        "09:30",
        18,
      ],
      [
        "Science Film Screening",
        "Watch a documentary about space exploration, followed by a discussion with the physics society.",
        "16:30",
        75,
      ],
    ];
    events.forEach(([title, description, time, seats], index) => {
      const date = new Date(Date.now() + (index + 1) * 3 * 86400000).toISOString().slice(0, 10);
      add.run(title, description, date + " " + time, seats, seats, new Date().toISOString());
    });
  }
  return db;
};
