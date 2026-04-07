/**
 * Courtside API — IIT Institute Sports Court Booking
 * Express + SQLite (better-sqlite3) + JWT admin auth
 *
 * Endpoints
 *   GET    /api/health
 *   GET    /api/courts
 *   POST   /api/courts                 (admin)
 *   DELETE /api/courts/:id             (admin)
 *
 *   GET    /api/slots?date=YYYY-MM-DD&courtId=xxx
 *   GET    /api/bookings               (admin sees all; ?user=name for self)
 *   POST   /api/bookings               (create – validates conflicts)
 *   PATCH  /api/bookings/:id/status    (admin: approve/reject)
 *   DELETE /api/bookings/:id           (admin or self if pending)
 *
 *   POST   /api/admin/login            -> { token }
 */

import express from "express";
import cors from "cors";
import Database from "better-sqlite3";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const PORT        = process.env.PORT || 4000;
const JWT_SECRET  = process.env.JWT_SECRET || "courtside-dev-secret-change-me";
const ADMIN_PASS  = process.env.ADMIN_PASS || "admin123";

/* -------------------- DB -------------------- */
const db = new Database(path.join(__dirname, "courtside.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS courts (
    id       TEXT PRIMARY KEY,
    name     TEXT NOT NULL,
    sport    TEXT NOT NULL,
    surface  TEXT NOT NULL,
    indoor   INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    court_id   TEXT NOT NULL,
    user_name  TEXT NOT NULL,
    date       TEXT NOT NULL,
    slot       TEXT NOT NULL,
    purpose    TEXT,
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL,
    FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_lookup
    ON bookings (court_id, date, slot, status);
`);

// Seed default courts if empty
const courtCount = db.prepare("SELECT COUNT(*) AS n FROM courts").get().n;
if (courtCount === 0) {
  const insert = db.prepare("INSERT INTO courts (id, name, sport, surface, indoor) VALUES (?, ?, ?, ?, ?)");
  const seed = [
    ["b1", "Badminton Court I",  "Badminton",    "Synthetic", 1],
    ["b2", "Badminton Court II", "Badminton",    "Synthetic", 1],
    ["t1", "Tennis Court A",     "Tennis",       "Hard",      0],
    ["t2", "Tennis Court B",     "Tennis",       "Clay",      0],
    ["s1", "Squash Court I",     "Squash",       "Wood",      1],
    ["s2", "Squash Court II",    "Squash",       "Wood",      1],
    ["tt1","Table Tennis Hall",  "Table Tennis", "Vinyl",     1],
  ];
  const tx = db.transaction((rows) => rows.forEach(r => insert.run(...r)));
  tx(seed);
  console.log("✓ Seeded default courts");
}

const SLOTS = ["06:00","07:00","08:00","09:00","16:00","17:00","18:00","19:00","20:00","21:00"];

/* -------------------- App -------------------- */
const app = express();
app.use(cors());
app.use(express.json());

// Request logger
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

/* -------------------- Helpers -------------------- */
function adminOnly(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== "admin") throw new Error("Not admin");
    req.admin = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function rowToCourt(r) {
  return { id: r.id, name: r.name, sport: r.sport, surface: r.surface, indoor: !!r.indoor };
}
function rowToBooking(r) {
  return {
    id: r.id,
    courtId: r.court_id,
    user: r.user_name,
    date: r.date,
    slot: r.slot,
    purpose: r.purpose,
    status: r.status,
    createdAt: r.created_at,
  };
}

function isValidDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s); }
function isValidSlot(s) { return SLOTS.includes(s); }

/* -------------------- Routes -------------------- */

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "courtside-api", time: Date.now() });
});

// ---- Admin auth ----
app.post("/api/admin/login", (req, res) => {
  const { passcode } = req.body || {};
  if (passcode !== ADMIN_PASS) return res.status(401).json({ error: "Incorrect passcode" });
  const token = jwt.sign({ role: "admin" }, JWT_SECRET, { expiresIn: "12h" });
  res.json({ token });
});

// ---- Courts ----
app.get("/api/courts", (_req, res) => {
  const rows = db.prepare("SELECT * FROM courts ORDER BY sport, name").all();
  res.json({ courts: rows.map(rowToCourt), slots: SLOTS });
});

app.post("/api/courts", adminOnly, (req, res) => {
  const { name, sport, surface, indoor } = req.body || {};
  if (!name || !sport || !surface) return res.status(400).json({ error: "name, sport, surface required" });
  const id = sport.slice(0, 1).toLowerCase() + Date.now().toString().slice(-6);
  db.prepare("INSERT INTO courts (id, name, sport, surface, indoor) VALUES (?, ?, ?, ?, ?)")
    .run(id, name.trim(), sport.trim(), surface.trim(), indoor ? 1 : 0);
  res.status(201).json({ court: rowToCourt({ id, name, sport, surface, indoor: indoor ? 1 : 0 }) });
});

app.delete("/api/courts/:id", adminOnly, (req, res) => {
  const r = db.prepare("DELETE FROM courts WHERE id = ?").run(req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Court not found" });
  res.json({ ok: true });
});

// ---- Slot availability ----
app.get("/api/slots", (req, res) => {
  const { date, courtId } = req.query;
  if (!date || !isValidDate(date)) return res.status(400).json({ error: "Valid date (YYYY-MM-DD) required" });

  const params = [date];
  let sql = "SELECT court_id, slot FROM bookings WHERE date = ? AND status != 'rejected'";
  if (courtId) { sql += " AND court_id = ?"; params.push(courtId); }
  const taken = db.prepare(sql).all(...params);

  // Build a map { courtId: { slot: true } }
  const map = {};
  for (const t of taken) {
    if (!map[t.court_id]) map[t.court_id] = {};
    map[t.court_id][t.slot] = true;
  }
  res.json({ date, slots: SLOTS, taken: map });
});

// ---- Bookings ----
app.get("/api/bookings", (req, res) => {
  const { user, status } = req.query;
  let sql = "SELECT * FROM bookings WHERE 1=1";
  const params = [];
  if (user)   { sql += " AND user_name = ?"; params.push(user); }
  if (status) { sql += " AND status = ?";    params.push(status); }
  sql += " ORDER BY created_at DESC";
  const rows = db.prepare(sql).all(...params);
  res.json({ bookings: rows.map(rowToBooking) });
});

app.post("/api/bookings", (req, res) => {
  const { courtId, user, date, slot, purpose } = req.body || {};

  // Validation
  if (!courtId || !user || !date || !slot)
    return res.status(400).json({ error: "courtId, user, date, slot are required" });
  if (!isValidDate(date)) return res.status(400).json({ error: "Invalid date" });
  if (!isValidSlot(slot)) return res.status(400).json({ error: "Invalid slot" });
  if (user.trim().length < 2) return res.status(400).json({ error: "Name too short" });

  const court = db.prepare("SELECT * FROM courts WHERE id = ?").get(courtId);
  if (!court) return res.status(404).json({ error: "Court not found" });

  // Conflict check + insert in a transaction (race-safe)
  try {
    const result = db.transaction(() => {
      const conflict = db.prepare(
        "SELECT 1 FROM bookings WHERE court_id = ? AND date = ? AND slot = ? AND status != 'rejected' LIMIT 1"
      ).get(courtId, date, slot);
      if (conflict) {
        const e = new Error("Slot already booked");
        e.code = "CONFLICT";
        throw e;
      }
      const info = db.prepare(
        "INSERT INTO bookings (court_id, user_name, date, slot, purpose, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)"
      ).run(courtId, user.trim(), date, slot, (purpose || "").trim() || "—", Date.now());
      return info.lastInsertRowid;
    })();

    const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(result);
    res.status(201).json({ booking: rowToBooking(row) });
  } catch (e) {
    if (e.code === "CONFLICT") return res.status(409).json({ error: "Slot already booked" });
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

app.patch("/api/bookings/:id/status", adminOnly, (req, res) => {
  const { status } = req.body || {};
  if (!["approved", "rejected", "pending"].includes(status))
    return res.status(400).json({ error: "Invalid status" });

  const r = db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(status, req.params.id);
  if (!r.changes) return res.status(404).json({ error: "Booking not found" });
  const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id);
  res.json({ booking: rowToBooking(row) });
});

app.delete("/api/bookings/:id", (req, res) => {
  // Allow if admin OR if user matches and status pending
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  let isAdmin = false;
  if (token) {
    try { isAdmin = jwt.verify(token, JWT_SECRET).role === "admin"; } catch {}
  }

  const row = db.prepare("SELECT * FROM bookings WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Booking not found" });

  if (!isAdmin) {
    const { user } = req.query;
    if (!user || row.user_name !== user || row.status !== "pending") {
      return res.status(403).json({ error: "Not allowed" });
    }
  }

  db.prepare("DELETE FROM bookings WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

/* -------------------- 404 -------------------- */
app.use((req, res) => res.status(404).json({ error: "Not found", path: req.path }));

/* -------------------- Start -------------------- */
app.listen(PORT, () => {
  console.log(`\n  ✦ Courtside API running on http://localhost:${PORT}`);
  console.log(`  ✦ Admin passcode: ${ADMIN_PASS}\n`);
});
