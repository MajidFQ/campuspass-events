const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const db = require("./db");

const secret = process.env.SESSION_SECRET;
if (!secret) throw new Error("Set SESSION_SECRET before starting the API.");

function authenticate(email, password) {
  if (typeof email !== "string" || typeof password !== "string") return null;
  const row = db
    .prepare("SELECT * FROM users WHERE email=?")
    .get(email.trim().toLowerCase());
  if (!row || !bcrypt.compareSync(password, row.password_hash)) return null;
  const { id, name, role } = row;
  return { id, name, role, email: row.email };
}

function issueToken(req, res) {
  const { username, password } = req.body;
  const user =
    typeof username === "string" &&
    authenticate(username.trim() + "@cui.edu", password);
  if (!user || !["staff", "student"].includes(user.role)) {
    return res.status(401).json({ error: "Invalid username or password." });
  }
  const accessToken = jwt.sign({}, secret, {
    subject: String(user.id),
    expiresIn: "8h",
    issuer: "cui-events",
  });
  res.set("Cache-Control", "no-store").json({ accessToken, user });
}

// The versioned API requires a bearer token. The original routes also accept
// the midterm's session cookie, including the existing staff reservation list.
function roles(...allowed) {
  return (req, res, next) => {
    const header = req.get("authorization");
    if (header || req.path.startsWith("/api/v1/")) {
      if (!header?.startsWith("Bearer "))
        return res.status(401).json({ error: "Please log in." });
      let payload;
      try {
        payload = jwt.verify(header.slice(7), secret, {
          algorithms: ["HS256"],
          issuer: "cui-events",
        });
      } catch {
        return res.status(401).json({ error: "Please sign in again." });
      }
      req.user = db
        .prepare("SELECT id, name, email, role FROM users WHERE id=?")
        .get(payload.sub);
    } else {
      req.user = req.session.user;
    }
    if (!req.user) return res.status(401).json({ error: "Please log in." });
    if (!allowed.includes(req.user.role))
      return res.status(403).json({ error: "You do not have permission." });
    res.set("Cache-Control", "no-store");
    next();
  };
}

module.exports = { authenticate, issueToken, roles, secret };
