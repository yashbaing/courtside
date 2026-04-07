// Real API client — talks to Express backend at /api (proxied in dev)

const BASE = import.meta.env.VITE_API_BASE || "/api";

let token = localStorage.getItem("courtside_token") || null;

function authHeaders() {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(opts.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export const api = {
  // ---- auth ----
  async adminLogin(passcode) {
    const r = await request("/admin/login", { method: "POST", body: JSON.stringify({ passcode }) });
    token = r.token;
    localStorage.setItem("courtside_token", token);
    return r;
  },
  adminLogout() {
    token = null;
    localStorage.removeItem("courtside_token");
  },
  hasAdminToken() { return !!token; },

  // ---- courts ----
  getCourts: () => request("/courts"),
  addCourt:  (court) => request("/courts", { method: "POST", body: JSON.stringify(court) }),
  delCourt:  (id) => request(`/courts/${id}`, { method: "DELETE" }),

  // ---- bookings ----
  getBookings: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/bookings${q ? `?${q}` : ""}`);
  },
  createBooking: (b) => request("/bookings", { method: "POST", body: JSON.stringify(b) }),
  setStatus:     (id, status) => request(`/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
  delBooking:    (id, user) => {
    const q = user ? `?user=${encodeURIComponent(user)}` : "";
    return request(`/bookings/${id}${q}`, { method: "DELETE" });
  },

  // ---- slots ----
  getSlots: (date, courtId) => {
    const q = new URLSearchParams({ date, ...(courtId ? { courtId } : {}) }).toString();
    return request(`/slots?${q}`);
  },
};
