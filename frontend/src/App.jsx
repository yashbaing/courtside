import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ChevronLeft, ChevronRight, Check, X, Plus, Trash2, Loader2, User, Shield
} from "lucide-react";
import { api } from "./api.js";

const todayPlus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const fmtDate     = (iso) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const fmtDateLong = (iso) => new Date(iso).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

const Pill = ({ status }) => {
  const map = {
    approved: { bg: "rgba(34,94,67,.1)",   fg: "#225e43", bd: "#225e43" },
    pending:  { bg: "rgba(184,137,60,.12)", fg: "#8a5f1f", bd: "#b8893c" },
    rejected: { bg: "rgba(139,30,45,.1)",   fg: "#8b1e2d", bd: "#8b1e2d" },
  }[status];
  return (
    <span className="font-mono text-[9px] uppercase tracking-[0.18em] px-2 py-1 border"
      style={{ backgroundColor: map.bg, color: map.fg, borderColor: map.bd }}>
      ◆ {status}
    </span>
  );
};

const Crest = ({ size = 56 }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} className="text-ink">
    <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeWidth="1"/>
    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="0.5"/>
    <path d="M50 12 L58 50 L50 88 L42 50 Z" fill="currentColor"/>
    <circle cx="50" cy="50" r="6" fill="var(--paper)" stroke="currentColor" strokeWidth="1"/>
    <text x="50" y="53" textAnchor="middle" fontSize="6" fill="currentColor" fontFamily="Cormorant Garamond, serif" fontStyle="italic">C</text>
    <path d="M20 50 Q50 25 80 50" fill="none" stroke="currentColor" strokeWidth="0.5"/>
    <path d="M20 50 Q50 75 80 50" fill="none" stroke="currentColor" strokeWidth="0.5"/>
  </svg>
);

export default function App() {
  const [loading, setLoading] = useState(true);
  const [courts, setCourts] = useState([]);
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [view, setView] = useState("user");
  const [adminAuthed, setAdminAuthed] = useState(api.hasAdminToken());
  const [toast, setToast] = useState(null);
  const [error, setError] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2800); };

  const refresh = useCallback(async () => {
    try {
      const [c, b] = await Promise.all([api.getCourts(), api.getBookings()]);
      setCourts(c.courts);
      setSlots(c.slots);
      setBookings(b.bookings);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { refresh().finally(() => setLoading(false)); }, [refresh]);

  // Live polling every 4s
  useEffect(() => {
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [refresh]);

  if (loading) {
    return (
      <div className="font-body min-h-screen bg-paper grid place-items-center">
        <div className="flex flex-col items-center gap-4 text-ink">
          <Crest size={48} />
          <Loader2 className="animate-spin" size={16} />
          <span className="font-mono text-[10px] uppercase tracking-[0.3em]">Loading the pavilion</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="font-body min-h-screen bg-paper grid place-items-center px-6">
        <div className="text-center max-w-md">
          <Crest size={48} />
          <div className="font-display text-3xl italic mt-4">Cannot reach the API</div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-crimson mt-2">{error}</div>
          <div className="font-mono text-[10px] text-ink/50 mt-4">
            Ensure the backend is running on port 4000:<br/>
            <code className="bg-paper2 px-2 py-1 mt-2 inline-block">cd backend && npm start</code>
          </div>
          <button onClick={() => { setLoading(true); refresh().finally(() => setLoading(false)); }}
            className="mt-6 bg-ink text-paper px-5 py-2 font-mono text-[10px] uppercase tracking-[0.2em] hover:bg-gold transition">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="font-body min-h-screen bg-paper text-ink relative grain">
      {/* Top ticker */}
      <div className="bg-ink text-paper overflow-hidden border-b border-gold/30">
        <div className="flex whitespace-nowrap py-2 ticker font-mono text-[10px] uppercase tracking-[0.3em] text-gold">
          {Array(2).fill(0).map((_, i) => (
            <div key={i} className="flex shrink-0">
              {["Indian Institute of Technology", "✦", "Department of Sports", "✦", "Established 1958", "✦", "Mens sana in corpore sano", "✦", "Live Court Reservations", "✦"].map((t, j) => (
                <span key={j} className="px-6">{t}</span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Header */}
      <header className="bg-paper border-b border-ink relative z-10">
        <div className="max-w-7xl mx-auto px-8 py-6 flex items-center justify-between gap-8">
          <div className="flex items-center gap-5">
            <Crest size={64} />
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-ink/60">Institute Sports Council</div>
              <div className="font-display text-4xl font-semibold leading-none mt-1 italic">Courtside</div>
              <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-gold mt-1">EST · MMXXV</div>
            </div>
          </div>
          <div className="hidden md:flex flex-col items-end gap-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-ink/60">{fmtDateLong(todayPlus(0))}</div>
            <nav className="flex items-center border border-ink">
              <button onClick={() => setView("user")}
                className={`px-5 py-2 text-[10px] font-mono uppercase tracking-[0.2em] transition ${view === "user" ? "bg-ink text-paper" : "hover:bg-paper2"}`}>
                <User size={11} className="inline mr-2 -mt-px" /> Member
              </button>
              <div className="w-px h-6 bg-ink" />
              <button onClick={() => setView("admin")}
                className={`px-5 py-2 text-[10px] font-mono uppercase tracking-[0.2em] transition ${view === "admin" ? "bg-ink text-paper" : "hover:bg-paper2"}`}>
                <Shield size={11} className="inline mr-2 -mt-px" /> Convenor
              </button>
            </nav>
          </div>
        </div>
        <div className="rule" />
      </header>

      {view === "user" ? (
        <UserView courts={courts} slots={slots} bookings={bookings} refresh={refresh} showToast={showToast} />
      ) : adminAuthed ? (
        <AdminView courts={courts} bookings={bookings} refresh={refresh} showToast={showToast}
          onLogout={() => { api.adminLogout(); setAdminAuthed(false); }} />
      ) : (
        <AdminLogin onAuth={() => { setAdminAuthed(true); showToast("Welcome, convenor."); }} showToast={showToast} />
      )}

      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-ink text-paper px-6 py-4 font-mono text-[10px] uppercase tracking-[0.25em] shadow-2xl border border-gold/40 fade-up">
          ✦ {toast}
        </div>
      )}

      <footer className="bg-ink text-paper mt-24">
        <div className="max-w-7xl mx-auto px-8 py-12 grid md:grid-cols-3 gap-8">
          <div>
            <Crest size={40} />
            <div className="font-display text-2xl italic mt-3">Courtside</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-paper/50 mt-2">
              Institute Sports Council<br/>Pavilion Complex · Campus
            </div>
          </div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold mb-3">Hours</div>
            <div className="font-display text-lg">06:00 — 22:00 daily</div>
            <div className="font-mono text-[10px] text-paper/60 mt-1">Slots open 14 days in advance</div>
          </div>
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold mb-3">Conduct</div>
            <div className="font-mono text-[10px] text-paper/70 leading-relaxed">
              Members are expected to honour their reservations.<br/>
              Repeated no-shows will incur suspension.
            </div>
          </div>
        </div>
        <div className="border-t border-paper/10">
          <div className="max-w-7xl mx-auto px-8 py-4 flex justify-between font-mono text-[9px] uppercase tracking-[0.3em] text-paper/40">
            <span>© Institute Sports Council</span>
            <span>Live · Synced 4s</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------- ADMIN LOGIN ---------- */
function AdminLogin({ onAuth, showToast }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true); setErr("");
    try {
      await api.adminLogin(pw);
      onAuth();
    } catch (e) {
      setErr(e.message);
    } finally { setLoading(false); }
  };

  return (
    <main className="max-w-md mx-auto px-6 pt-24 pb-32 relative z-10">
      <div className="text-center mb-10 fade-up">
        <div className="flex justify-center"><Crest size={72} /></div>
        <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-ink/60 mt-4">Restricted Access</div>
        <h1 className="font-display text-5xl italic font-semibold mt-2">Convenor's Desk</h1>
      </div>
      <div className="border border-ink p-8 bg-paper2/40 fade-up delay-1">
        <label className="block">
          <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/60 mb-2">Passcode</div>
          <input type="password" value={pw} onChange={e => { setPw(e.target.value); setErr(""); }}
            onKeyDown={e => e.key === "Enter" && submit()}
            className="w-full bg-transparent border-b border-ink py-2 focus:outline-none focus:border-b-2 font-mono text-sm" placeholder="••••••••" autoFocus />
        </label>
        {err && <div className="mt-3 text-xs text-crimson font-mono">⚠ {err}</div>}
        <div className="mt-2 text-[9px] font-mono text-ink/40 uppercase tracking-widest">Demo passcode: admin123</div>
        <button onClick={submit} disabled={loading}
          className="mt-8 w-full bg-ink text-paper py-3 font-mono text-[10px] uppercase tracking-[0.25em] hover:bg-gold transition disabled:opacity-50">
          {loading ? "Authenticating…" : "Authenticate →"}
        </button>
      </div>
    </main>
  );
}

/* ---------- USER VIEW ---------- */
function UserView({ courts, slots, bookings, refresh, showToast }) {
  const [sportFilter, setSportFilter] = useState("All");
  const [date, setDate] = useState(todayPlus(0));
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: localStorage.getItem("courtside_user") || "", purpose: "" });
  const [submitting, setSubmitting] = useState(false);

  const sports = ["All", ...Array.from(new Set(courts.map(c => c.sport)))];
  const visibleCourts = useMemo(
    () => sportFilter === "All" ? courts : courts.filter(c => c.sport === sportFilter),
    [sportFilter, courts]
  );

  const isBooked = (courtId, slot) =>
    bookings.some(b => b.courtId === courtId && b.date === date && b.slot === slot && b.status !== "rejected");

  const shiftDate = (n) => { const d = new Date(date); d.setDate(d.getDate() + n); setDate(d.toISOString().slice(0, 10)); };

  const submitBooking = async () => {
    if (!form.name.trim() || !selected) return;
    setSubmitting(true);
    try {
      await api.createBooking({
        courtId: selected.courtId,
        user: form.name.trim(),
        date,
        slot: selected.slot,
        purpose: form.purpose.trim(),
      });
      localStorage.setItem("courtside_user", form.name.trim());
      setShowForm(false); setSelected(null); setForm({ ...form, purpose: "" });
      showToast("Reservation lodged — awaiting approval.");
      await refresh();
    } catch (e) {
      showToast(e.message);
    } finally { setSubmitting(false); }
  };

  const cancelMine = async (id) => {
    try {
      await api.delBooking(id, form.name);
      showToast("Reservation withdrawn.");
      await refresh();
    } catch (e) { showToast(e.message); }
  };

  const myName = form.name.trim();
  const myBookings = bookings.filter(b => myName && b.user === myName).slice(0, 6);
  const dayBookings = bookings.filter(b => b.date === date && b.status !== "rejected");
  const totalSlots = courts.length * slots.length;
  const occupied = dayBookings.length;
  const occupancyPct = totalSlots ? Math.round((occupied / totalSlots) * 100) : 0;

  return (
    <main className="max-w-7xl mx-auto px-8 pt-16 pb-20 relative z-10">
      <section className="grid md:grid-cols-12 gap-8 mb-16">
        <div className="md:col-span-8 fade-up">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold mb-4">№ 01 · Reservations</div>
          <h1 className="font-display text-[88px] md:text-[112px] font-semibold leading-[0.85] tracking-tight">
            The court<br/>
            <span className="italic">awaits your</span><br/>
            <span className="text-gold">arrival.</span>
          </h1>
        </div>
        <div className="md:col-span-4 flex flex-col justify-end gap-6 fade-up delay-2">
          <div className="border-l-2 border-ink pl-5">
            <p className="font-display text-lg italic leading-relaxed">
              "A privilege of the institute, granted to those who play with discipline and grace."
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-ink/20">
            <Stat label="Courts" value={courts.length} />
            <Stat label="Today" value={occupied} />
            <Stat label="Filled" value={`${occupancyPct}%`} />
          </div>
        </div>
      </section>

      <section className="double-rule mb-10 fade-up delay-3">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-4 px-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mr-2">Discipline /</span>
              {sports.map(s => (
                <button key={s} onClick={() => setSportFilter(s)}
                  className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.2em] border transition ${sportFilter === s ? "bg-ink text-paper border-ink" : "border-ink/20 text-ink/70 hover:border-ink hover:text-ink"}`}>
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => shiftDate(-1)} className="w-9 h-9 grid place-items-center border border-ink/20 hover:bg-ink hover:text-paper transition">
                <ChevronLeft size={14} />
              </button>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="font-mono text-[11px] uppercase tracking-widest px-4 py-2 border border-ink bg-transparent focus:outline-none" />
              <button onClick={() => shiftDate(1)} className="w-9 h-9 grid place-items-center border border-ink/20 hover:bg-ink hover:text-paper transition">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6 mb-20">
        {visibleCourts.length === 0 && (
          <div className="text-center text-ink/40 font-mono text-xs uppercase tracking-widest py-16 border border-dashed border-ink/30">
            No courts in this discipline.
          </div>
        )}
        {visibleCourts.map((court, idx) => (
          <article key={court.id} className="group border border-ink/20 hover:border-ink transition-all bg-paper hover:bg-paper2/30 fade-up" style={{ animationDelay: `${idx * 0.05}s` }}>
            <div className="grid md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-3 flex flex-col justify-between">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold">№ {String(idx + 1).padStart(2, "0")} · {court.sport}</div>
                  <h3 className="font-display text-3xl font-semibold leading-tight mt-2 italic">{court.name}</h3>
                </div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/50 mt-3 flex items-center gap-3">
                  <span>◇ {court.surface}</span>
                  <span>◇ {court.indoor ? "Indoor" : "Open-air"}</span>
                </div>
              </div>
              <div className="md:col-span-9">
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/40 mb-3">Available hours</div>
                <div className="grid grid-cols-5 md:grid-cols-10 gap-1.5">
                  {slots.map(slot => {
                    const booked = isBooked(court.id, slot);
                    return (
                      <button key={slot} disabled={booked}
                        onClick={() => { setSelected({ courtId: court.id, slot }); setShowForm(true); }}
                        className={`relative font-mono text-[10px] py-3 border transition ${
                          booked
                            ? "bg-paper2 text-ink/25 border-paper2 cursor-not-allowed"
                            : "border-ink/20 hover:border-ink hover:bg-ink hover:text-paper text-ink"
                        }`}>
                        <span className={booked ? "line-through" : ""}>{slot}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section>
        <div className="flex items-end justify-between border-b border-ink pb-3 mb-8">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold">№ 02</div>
            <h2 className="font-display text-5xl italic font-semibold leading-none mt-1">Your reservations</h2>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50">
            {myName ? `Filed under — ${myName}` : "Submit a request to populate"}
          </span>
        </div>
        {myBookings.length === 0 ? (
          <div className="text-ink/40 text-sm font-mono uppercase tracking-widest text-center py-12 border border-dashed border-ink/20">
            No reservations on record.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {myBookings.map(b => {
              const court = courts.find(c => c.id === b.courtId);
              return (
                <div key={b.id} className="border border-ink/20 p-5 flex justify-between items-start hover:border-ink transition bg-paper">
                  <div className="flex-1">
                    <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-gold">{court?.sport}</div>
                    <div className="font-display text-2xl italic font-semibold leading-tight mt-1">{court?.name || "—"}</div>
                    <div className="font-mono text-[10px] text-ink/60 mt-3 flex gap-3">
                      <span>◷ {fmtDate(b.date)}</span>
                      <span>◴ {b.slot}</span>
                    </div>
                    <div className="text-xs text-ink/50 mt-1 italic font-display">"{b.purpose}"</div>
                  </div>
                  <div className="flex flex-col items-end gap-2 ml-4">
                    <Pill status={b.status} />
                    {b.status === "pending" && (
                      <button onClick={() => cancelMine(b.id)} className="text-[9px] font-mono uppercase tracking-[0.2em] text-ink/40 hover:text-crimson">
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {showForm && selected && (
        <div className="fixed inset-0 z-40 bg-ink/60 backdrop-blur-sm grid place-items-center px-4">
          <div className="bg-paper border border-ink max-w-md w-full relative fade-up">
            <div className="bg-ink text-paper px-8 py-5 flex items-center justify-between">
              <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold">Reservation slip</div>
              <button onClick={() => setShowForm(false)} className="text-paper/70 hover:text-paper">
                <X size={18} />
              </button>
            </div>
            <div className="p-8">
              <h3 className="font-display text-4xl italic font-semibold leading-tight">
                {courts.find(c => c.id === selected.courtId)?.name}
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="font-mono text-[10px] px-3 py-1.5 bg-ink text-paper">{fmtDate(date)}</span>
                <span className="font-mono text-[10px] px-3 py-1.5 border border-ink">{selected.slot} — {String(parseInt(selected.slot)+1).padStart(2,'0')}:00</span>
              </div>
              <div className="mt-8 space-y-5">
                <label className="block">
                  <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mb-1">Member name</div>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    className="w-full bg-transparent border-b border-ink py-2 focus:outline-none focus:border-b-2 font-display text-xl italic"
                    placeholder="Aarav Krishnan" autoFocus />
                </label>
                <label className="block">
                  <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mb-1">Purpose · optional</div>
                  <input value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })}
                    className="w-full bg-transparent border-b border-ink py-2 focus:outline-none focus:border-b-2 font-display text-lg italic"
                    placeholder="Practice, friendly, coaching…" />
                </label>
              </div>
              <button onClick={submitBooking} disabled={!form.name.trim() || submitting}
                className="mt-10 w-full bg-ink text-paper py-4 font-mono text-[10px] uppercase tracking-[0.3em] hover:bg-gold disabled:bg-ink/30 disabled:cursor-not-allowed transition">
                {submitting ? "Lodging…" : "Lodge request →"}
              </button>
              <div className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.25em] text-ink/40">
                Subject to convenor's approval
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

const Stat = ({ label, value }) => (
  <div>
    <div className="font-display text-4xl font-semibold leading-none">{value}</div>
    <div className="font-mono text-[8px] uppercase tracking-[0.25em] text-ink/50 mt-1">{label}</div>
  </div>
);

/* ---------- ADMIN VIEW ---------- */
function AdminView({ courts, bookings, refresh, showToast, onLogout }) {
  const [filter, setFilter] = useState("all");
  const [showAddCourt, setShowAddCourt] = useState(false);
  const [newCourt, setNewCourt] = useState({ name: "", sport: "Badminton", surface: "Synthetic", indoor: true });

  const filtered = bookings.filter(b => filter === "all" || b.status === filter);
  const stats = {
    pending:  bookings.filter(b => b.status === "pending").length,
    approved: bookings.filter(b => b.status === "approved").length,
    rejected: bookings.filter(b => b.status === "rejected").length,
    total:    bookings.length,
  };

  const decide = async (id, status) => {
    try { await api.setStatus(id, status); showToast(`Booking ${status}.`); await refresh(); }
    catch (e) { showToast(e.message); }
  };
  const removeBooking = async (id) => {
    try { await api.delBooking(id); showToast("Booking expunged."); await refresh(); }
    catch (e) { showToast(e.message); }
  };
  const addCourt = async () => {
    if (!newCourt.name.trim()) return;
    try {
      await api.addCourt(newCourt);
      setShowAddCourt(false);
      setNewCourt({ name: "", sport: "Badminton", surface: "Synthetic", indoor: true });
      showToast("Court inducted.");
      await refresh();
    } catch (e) { showToast(e.message); }
  };
  const removeCourt = async (id) => {
    try { await api.delCourt(id); showToast("Court retired."); await refresh(); }
    catch (e) { showToast(e.message); }
  };

  return (
    <main className="max-w-7xl mx-auto px-8 pt-16 pb-20 relative z-10">
      <section className="mb-14 grid md:grid-cols-12 gap-8 items-end fade-up">
        <div className="md:col-span-9">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-gold">№ 00 · Convenor's Console</div>
          <h1 className="font-display text-[100px] font-semibold leading-[0.85] tracking-tight mt-3">
            <span className="italic">Adjudicate.</span>
          </h1>
        </div>
        <div className="md:col-span-3 flex flex-col items-end gap-3">
          <button onClick={onLogout} className="font-mono text-[10px] uppercase tracking-[0.25em] border border-ink/30 px-4 py-2 hover:bg-ink hover:text-paper transition">
            Sign out →
          </button>
        </div>
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-px bg-ink mb-16 border border-ink">
        {[
          { label: "In review",  n: stats.pending,  accent: "var(--gold)" },
          { label: "Approved",   n: stats.approved, accent: "#225e43" },
          { label: "Declined",   n: stats.rejected, accent: "var(--crimson)" },
          { label: "All-time",   n: stats.total,    accent: "var(--ink)" },
        ].map((s, i) => (
          <div key={s.label} className="bg-paper p-6 fade-up" style={{ animationDelay: `${i * 0.07}s` }}>
            <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50">{s.label}</div>
            <div className="font-display text-7xl font-semibold mt-3 leading-none" style={{ color: s.accent }}>{s.n}</div>
            <div className="mt-3 h-px" style={{ backgroundColor: s.accent }} />
          </div>
        ))}
      </section>

      <section className="double-rule mb-6">
        <div>
          <div className="flex gap-2 flex-wrap items-center px-1">
            <span className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mr-2">Filter /</span>
            {["all","pending","approved","rejected"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.2em] border transition ${filter === f ? "bg-ink text-paper border-ink" : "border-ink/20 hover:border-ink"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="border border-ink mb-20 bg-paper">
        <div className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-ink bg-ink text-paper font-mono text-[9px] uppercase tracking-[0.25em]">
          <div className="col-span-3">Court</div>
          <div className="col-span-2">Date</div>
          <div className="col-span-1">Hour</div>
          <div className="col-span-2">Member</div>
          <div className="col-span-2">Purpose</div>
          <div className="col-span-2 text-right">Verdict</div>
        </div>
        {filtered.length === 0 && (
          <div className="px-6 py-16 text-center text-ink/40 font-mono text-[10px] uppercase tracking-[0.25em]">
            ◆ The ledger is empty ◆
          </div>
        )}
        {filtered.map(b => {
          const court = courts.find(c => c.id === b.courtId);
          return (
            <div key={b.id} className="grid grid-cols-12 gap-4 px-6 py-5 border-b border-ink/10 items-center hover:bg-paper2/50 transition">
              <div className="col-span-3">
                <div className="font-display text-xl italic font-semibold leading-tight">{court?.name || "Retired court"}</div>
                <div className="font-mono text-[9px] text-gold uppercase tracking-[0.2em] mt-0.5">{court?.sport}</div>
              </div>
              <div className="col-span-2 font-mono text-[10px]">{fmtDate(b.date)}</div>
              <div className="col-span-1 font-mono text-[10px]">{b.slot}</div>
              <div className="col-span-2 font-display text-base italic">{b.user}</div>
              <div className="col-span-2 text-[11px] italic text-ink/60 font-display">"{b.purpose}"</div>
              <div className="col-span-2 flex justify-end gap-2 items-center">
                {b.status === "pending" ? (
                  <>
                    <button onClick={() => decide(b.id, "approved")}
                      className="w-8 h-8 grid place-items-center border border-ink hover:bg-ink hover:text-paper transition" title="Approve">
                      <Check size={13} />
                    </button>
                    <button onClick={() => decide(b.id, "rejected")}
                      className="w-8 h-8 grid place-items-center border border-crimson text-crimson hover:bg-crimson hover:text-paper transition" title="Reject">
                      <X size={13} />
                    </button>
                  </>
                ) : (
                  <>
                    <Pill status={b.status} />
                    <button onClick={() => removeBooking(b.id)} className="text-ink/30 hover:text-crimson" title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <section>
        <div className="flex items-end justify-between border-b border-ink pb-3 mb-8">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold">№ 03</div>
            <h2 className="font-display text-5xl italic font-semibold leading-none mt-1">Facilities ledger</h2>
          </div>
          <button onClick={() => setShowAddCourt(true)}
            className="font-mono text-[10px] uppercase tracking-[0.25em] border border-ink px-4 py-2.5 hover:bg-ink hover:text-paper transition flex items-center gap-2">
            <Plus size={12} /> Induct court
          </button>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          {courts.map((c, i) => (
            <div key={c.id} className="border border-ink/20 hover:border-ink p-5 flex justify-between items-center transition bg-paper">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-gold">№ {String(i + 1).padStart(2,"0")}</div>
                <div className="font-display text-2xl italic font-semibold mt-1">{c.name}</div>
                <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/50 mt-1">
                  {c.sport} ◇ {c.surface} ◇ {c.indoor ? "Indoor" : "Open-air"}
                </div>
              </div>
              <button onClick={() => removeCourt(c.id)} className="text-ink/30 hover:text-crimson">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {showAddCourt && (
        <div className="fixed inset-0 z-40 bg-ink/60 backdrop-blur-sm grid place-items-center px-4">
          <div className="bg-paper border border-ink max-w-md w-full relative fade-up">
            <div className="bg-ink text-paper px-8 py-5 flex items-center justify-between">
              <div className="font-mono text-[9px] uppercase tracking-[0.3em] text-gold">New facility</div>
              <button onClick={() => setShowAddCourt(false)} className="text-paper/70 hover:text-paper">
                <X size={18} />
              </button>
            </div>
            <div className="p-8">
              <h3 className="font-display text-4xl italic font-semibold">Induct a court</h3>
              <div className="mt-6 space-y-5">
                <label className="block">
                  <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mb-1">Designation</div>
                  <input value={newCourt.name} onChange={e => setNewCourt({ ...newCourt, name: e.target.value })}
                    className="w-full bg-transparent border-b border-ink py-2 focus:outline-none focus:border-b-2 font-display text-xl italic"
                    placeholder="Tennis Court C" autoFocus />
                </label>
                <label className="block">
                  <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mb-1">Discipline</div>
                  <select value={newCourt.sport} onChange={e => setNewCourt({ ...newCourt, sport: e.target.value })}
                    className="w-full bg-transparent border-b border-ink py-2 focus:outline-none font-display text-lg italic">
                    <option>Badminton</option><option>Tennis</option><option>Squash</option>
                    <option>Basketball</option><option>Table Tennis</option><option>Volleyball</option>
                  </select>
                </label>
                <label className="block">
                  <div className="font-mono text-[9px] uppercase tracking-[0.25em] text-ink/50 mb-1">Surface</div>
                  <input value={newCourt.surface} onChange={e => setNewCourt({ ...newCourt, surface: e.target.value })}
                    className="w-full bg-transparent border-b border-ink py-2 focus:outline-none focus:border-b-2 font-display text-lg italic" />
                </label>
                <label className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] cursor-pointer">
                  <input type="checkbox" checked={newCourt.indoor} onChange={e => setNewCourt({ ...newCourt, indoor: e.target.checked })}
                    className="accent-ink w-4 h-4" />
                  Indoor facility
                </label>
              </div>
              <button onClick={addCourt} disabled={!newCourt.name.trim()}
                className="mt-10 w-full bg-ink text-paper py-4 font-mono text-[10px] uppercase tracking-[0.3em] hover:bg-gold disabled:bg-ink/30 disabled:cursor-not-allowed transition">
                Induct court →
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
