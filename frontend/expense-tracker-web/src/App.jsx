import React, { useEffect, useState } from "react";
import {
  hasSession, clearTokens, setSessionExpiredHandler, loginUser, registerUser,
  fetchExpenses, createExpense, deleteExpense, getErrorMessage,
  formatMoney, sumAmounts, todayString,
} from "./api.js";

export default function App() {
  const [signedIn, setSignedIn] = useState(hasSession());
  const [view, setView] = useState("login"); // login | register

  useEffect(() => { setSessionExpiredHandler(() => setSignedIn(false)); }, []);

  if (signedIn) {
    return <Expenses onLogout={() => { clearTokens(); setSignedIn(false); }} />;
  }
  return (
    <AuthForm
      mode={view}
      onSwitch={() => setView(view === "login" ? "register" : "login")}
      onDone={() => setSignedIn(true)}
    />
  );
}

function AuthForm({ mode, onSwitch, onDone }) {
  const isLogin = mode === "login";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!username.trim() || !password) return setError("Enter your username and password.");
    setBusy(true); setError("");
    try {
      if (!isLogin) await registerUser(username.trim(), password);
      await loginUser(username.trim(), password);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="card narrow">
      <h1>Expense Tracker</h1>
      <p className="muted">{isLogin ? "Log in to see your expenses." : "Create an account to get started."}</p>
      <form onSubmit={submit}>
        <label>Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? "current-password" : "new-password"} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}</button>
      </form>
      <button className="link" onClick={onSwitch}>
        {isLogin ? "No account? Create one" : "Have an account? Log in"}
      </button>
    </main>
  );
}

function Expenses({ onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayString());
  const [saving, setSaving] = useState(false);

  async function load() {
    try { setError(""); setItems(await fetchExpenses()); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    const clean = amount.trim().replace(",", ".");
    if (!title.trim()) return setError("Enter a title for this expense.");
    if (!/^\d+(\.\d{1,2})?$/.test(clean) || Number(clean) <= 0)
      return setError("Enter an amount greater than 0, with up to 2 decimals.");
    if (!date) return setError("Pick a date.");
    setSaving(true); setError("");
    try {
      await createExpense({ title: title.trim(), amount: clean, date });
      setTitle(""); setAmount(""); setDate(todayString());
      await load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setSaving(false); }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await deleteExpense(item.id);
      setItems((cur) => cur.filter((x) => x.id !== item.id));
    } catch (e) { setError(getErrorMessage(e)); }
  }

  return (
    <main className="wrap">
      <header className="top">
        <h1>My expenses</h1>
        <button className="link" onClick={onLogout}>Log out</button>
      </header>

      <section className="card summary">
        <span className="muted">Total spent</span>
        <strong>{formatMoney(sumAmounts(items))}</strong>
      </section>

      <form className="card add" onSubmit={add}>
        <h2>Add expense</h2>
        <div className="row">
          <label className="grow">Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter item" maxLength={100} />
          </label>
          <label>Amount
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" inputMode="decimal" />
          </label>
          <label>Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="primary" disabled={saving}>{saving ? "Saving…" : "Save expense"}</button>
      </form>

      <section className="card list">
        {loading ? <p className="muted pad">Loading…</p>
          : items.length === 0 ? <p className="muted pad">No expenses yet. Add your first one above.</p>
          : items.map((x) => (
            <div className="item" key={x.id}>
              <div className="grow">
                <div className="t">{x.title}</div>
                <div className="muted small">{x.date}</div>
              </div>
              <div className="amt">{formatMoney(x.amount)}</div>
              <button className="danger" onClick={() => remove(x)}>Delete</button>
            </div>
          ))}
      </section>
    </main>
  );
}
