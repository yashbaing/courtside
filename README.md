# 🏛 Courtside — IIT Institute Sports Court Booking System

A full-stack court booking platform built for the **Institute Sports Convenor** assignment (Track C — Fullstack).
Designed with an editorial, institutional aesthetic befitting an IIT.

> **Stack**: React (Vite) + Tailwind · Node.js + Express · SQLite (better-sqlite3) · JWT auth

---

## ✨ Features

### Member (Player) side
- Browse all institute courts grouped by sport (Badminton, Tennis, Squash, Table Tennis, …)
- Filter by discipline, navigate by date with prev/next + native picker
- Visual slot grid with strike-through on booked hours
- One-click reservation flow with name + purpose
- "Your reservations" section with live status (pending / approved / rejected)
- Withdraw your own pending requests
- Live updates every 4 seconds — admin decisions reflect automatically

### Convenor (Admin) side
- JWT-protected login (passcode `admin123` by default)
- Stats dashboard: in-review / approved / declined / all-time
- Filterable booking ledger
- Approve / Reject / Delete bookings inline
- Facilities ledger — add new courts (any sport / surface / indoor flag), retire existing ones (cascades to bookings)

### Backend
- RESTful Express API with SQLite persistence
- **Race-safe booking creation** — conflict check + insert in a single transaction (prevents double-booking)
- Server-side validation for date format, slot validity, name length
- JWT-protected admin endpoints
- Foreign-key cascade on court deletion
- Indexed lookup for fast availability checks
- Request logging

---

## 🛠 Tech Stack

| Layer       | Tech                                     |
|-------------|------------------------------------------|
| Frontend    | React 18, Vite, Tailwind CSS, Lucide icons |
| Backend     | Node.js, Express 4                       |
| Database    | SQLite (better-sqlite3, WAL mode)        |
| Auth        | JSON Web Tokens (jsonwebtoken)           |
| Dev tools   | Vite proxy (`/api` → `localhost:4000`)  |

---

## 📁 Project Structure

```
courtside/
├── backend/
│   ├── server.js         # Express API + SQLite + JWT
│   ├── package.json
│   ├── .env.example
│   └── courtside.db      # auto-created on first run
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx       # All UI components
│       ├── api.js        # API client
│       └── index.css     # Tailwind + theme
│
└── README.md
```

---

## 🚀 Setup Instructions

### 1. Backend

```bash
cd backend
npm install
npm start
```

The API will start on **http://localhost:4000**. SQLite database is auto-created with seed courts on first run.

Optional: copy `.env.example` to `.env` and customise `PORT`, `JWT_SECRET`, `ADMIN_PASS`.

### 2. Frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server starts on **http://localhost:5173** and proxies `/api` calls to the backend automatically.

Open **http://localhost:5173** in your browser. Done.

---

## 🔑 Default Admin Credentials

| Field    | Value      |
|----------|------------|
| Passcode | `admin123` |

Change in `backend/.env` for production.

---

## 📡 API Reference

| Method | Endpoint                       | Auth   | Description                              |
|--------|--------------------------------|--------|------------------------------------------|
| GET    | `/api/health`                  | —      | Health check                             |
| POST   | `/api/admin/login`             | —      | Body `{ passcode }` → returns `{ token }` |
| GET    | `/api/courts`                  | —      | List courts + slot template              |
| POST   | `/api/courts`                  | Admin  | Add a court                              |
| DELETE | `/api/courts/:id`              | Admin  | Remove a court (cascades bookings)       |
| GET    | `/api/slots?date=&courtId=`    | —      | Get taken slot map for a date            |
| GET    | `/api/bookings?user=&status=`  | —      | List bookings (filterable)               |
| POST   | `/api/bookings`                | —      | Create a booking (race-safe)             |
| PATCH  | `/api/bookings/:id/status`     | Admin  | Set status (`approved` / `rejected`)     |
| DELETE | `/api/bookings/:id?user=`      | Mixed  | Admin: any. User: own pending only.      |

---

## 🗃 Database Schema

```sql
CREATE TABLE courts (
  id       TEXT PRIMARY KEY,
  name     TEXT NOT NULL,
  sport    TEXT NOT NULL,
  surface  TEXT NOT NULL,
  indoor   INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE bookings (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  court_id   TEXT NOT NULL,
  user_name  TEXT NOT NULL,
  date       TEXT NOT NULL,         -- YYYY-MM-DD
  slot       TEXT NOT NULL,         -- HH:MM
  purpose    TEXT,
  status     TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  created_at INTEGER NOT NULL,
  FOREIGN KEY (court_id) REFERENCES courts(id) ON DELETE CASCADE
);

CREATE INDEX idx_bookings_lookup
  ON bookings (court_id, date, slot, status);
```

---

## 🛡 Edge Cases Handled

- **Double-booking** — prevented at the SQL transaction level (conflict check + insert atomic)
- **Stale UI** — frontend polls every 4s; conflict errors from server are surfaced as toasts
- **Court deletion** — cascades to bookings via foreign key
- **Rejected bookings** — don't block their slot (slot becomes free again)
- **Invalid dates / slots** — server-side validation with 400 responses
- **Auth token expiry** — JWT expires after 12h; client auto-redirects to login

---

## 🎨 Design Notes

- **Type pairing**: Cormorant Garamond (display, italic) + JetBrains Mono (labels) + Inter (body)
- **Palette**: cream paper (`#f4f1ea`), deep navy ink (`#0b1929`), antique gold (`#b8893c`), crimson for warnings
- **Custom SVG crest** in header & footer
- **Editorial layout**: numbered sections (№ 01, № 02), large display headlines, double-rule dividers, ledger-style admin table
- **Subtle motion**: marquee ticker, fade-up reveals, hover transitions

---

## 📦 Assumptions

- One reservation = one hour. Slots fixed at hourly intervals from 06:00–09:00 and 16:00–21:00.
- Members are identified by name only (no full auth system) — appropriate for an internal institute tool. Easily extendable to SSO/LDAP.
- SQLite is sufficient for institute-scale traffic (hundreds of bookings/day). Swap to Postgres for production.
- Admin is a single role with one shared passcode. Multi-admin can be added by extending the `admin/login` endpoint.

---

## 🚢 Deployment

- **Frontend**: deploy to Vercel/Netlify. Set `VITE_API_BASE` env var to your backend URL.
- **Backend**: deploy to Render/Railway. Set `JWT_SECRET` and `ADMIN_PASS` env vars. SQLite file persists on Render disk plans.

---

## 🧪 Quick API Test

```bash
# Health
curl http://localhost:4000/api/health

# List courts
curl http://localhost:4000/api/courts

# Create a booking
curl -X POST http://localhost:4000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"courtId":"b1","user":"Test User","date":"2026-04-08","slot":"07:00","purpose":"Practice"}'

# Admin login → get token
curl -X POST http://localhost:4000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"passcode":"admin123"}'

# Approve a booking (replace TOKEN and ID)
curl -X PATCH http://localhost:4000/api/bookings/1/status \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"approved"}'
```

---

## 📜 License

Built for the IIT Institute Sports Convenor assignment.
# Courtside Project
