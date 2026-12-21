// Same endpoints as the mobile app, using fetch and localStorage.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export const CURRENCY_SYMBOL = "₹";

const ACCESS = "access_token";
const REFRESH = "refresh_token";

const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};

export const hasSession = () => Boolean(store.get(REFRESH));
export function clearTokens() { store.del(ACCESS); store.del(REFRESH); }

let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

class ApiError extends Error {
  constructor(status, data) { super("API error"); this.status = status; this.data = data; }
}

async function raw(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = store.get(ACCESS);
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(API_URL + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, null);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

let refreshing = null;
async function refreshAccess() {
  const refresh = store.get(REFRESH);
  if (!refresh) throw new ApiError(401, null);
  const data = await raw("/api/token/refresh/", { method: "POST", body: { refresh }, auth: false });
  store.set(ACCESS, data.access);
  if (data.refresh) store.set(REFRESH, data.refresh);
}

// Retries once after refreshing the access token on a 401.
async function request(path, opts) {
  try {
    return await raw(path, opts);
  } catch (e) {
    if (e.status !== 401 || opts?.auth === false) throw e;
    try {
      refreshing = refreshing || refreshAccess().finally(() => { refreshing = null; });
      await refreshing;
      return await raw(path, opts);
    } catch (e2) {
      clearTokens();
      onSessionExpired();
      throw e2;
    }
  }
}

export const registerUser = (username, password) =>
  request("/api/user/register/", { method: "POST", body: { username, password }, auth: false });

export async function loginUser(username, password) {
  const data = await request("/api/token/", { method: "POST", body: { username, password }, auth: false });
  store.set(ACCESS, data.access);
  store.set(REFRESH, data.refresh);
}

export const fetchExpenses = () => request("/api/expenses/");
export const createExpense = (expense) => request("/api/expenses/", { method: "POST", body: expense });
export const deleteExpense = (id) => request(`/api/expenses/delete/${id}/`, { method: "DELETE" });

export function getErrorMessage(e) {
  if (!e.status) return "Can't reach the server. Is Django running on port 8000?";
  const { status, data } = e;
  if (data && typeof data === "object") {
    const lines = Object.entries(data).map(([field, v]) => {
      const text = Array.isArray(v) ? v.join(" ") : String(v);
      return field === "detail" || field === "non_field_errors"
        ? text
        : `${field.charAt(0).toUpperCase() + field.slice(1)}: ${text}`;
    });
    if (lines.length) return lines.join("\n");
  }
  if (status === 400) return "The server rejected the request. Check DJANGO_ALLOWED_HOSTS.";
  return `Something went wrong on the server (error ${status}). Try again.`;
}

// ---- helpers ----
export function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatMoney(value) {
  return CURRENCY_SYMBOL + (Number(value) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

export const sumAmounts = (list) =>
  list.reduce((s, e) => s + Math.round(Number(e.amount) * 100), 0) / 100;
