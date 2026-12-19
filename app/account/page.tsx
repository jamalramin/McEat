"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Customer = { id: number; name: string; email: string; createdAt: string };
type OrderLine = { id: string; name: string; price: number; quantity: number };
type CustomerOrder = {
  id: number;
  items: OrderLine[];
  total: number;
  status: string;
  createdAt: string;
};
type AccountData = { customer: Customer; orders: CustomerOrder[] };

const money = (amount: number) => `$${amount.toFixed(2)}`;

function formatDate(date: string) {
  const parsed = new Date(`${date.replace(" ", "T")}Z`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
}

export default function AccountPage() {
  const [account, setAccount] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        const session = (await response.json()) as { customer?: Customer | null };
        if (!response.ok) throw new Error("Could not check your account session.");
        if (!session.customer) return null;
        const profileResponse = await fetch("/api/account", { cache: "no-store" });
        const result = (await profileResponse.json()) as AccountData & { error?: string };
        if (!profileResponse.ok) throw new Error(result.error ?? "Could not load your account.");
        return result;
      })
      .then((result) => {
        if (active) setAccount(result);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Could not load your account.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${mode === "register" ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? { name, email, password }
            : { email, password },
        ),
      });
      const result = (await response.json()) as { customer?: Customer; error?: string };
      if (!response.ok || !result.customer) {
        setError(result.error ?? "We couldn't sign you in. Please try again.");
        return;
      }

      const profileResponse = await fetch("/api/account", { cache: "no-store" });
      const profile = (await profileResponse.json()) as AccountData & { error?: string };
      if (!profileResponse.ok) throw new Error(profile.error ?? "Your account could not be loaded.");
      setAccount(profile);
      setPassword("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "We couldn't sign you in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    setError("");
    try {
      const response = await fetch("/api/auth/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Could not sign out. Please try again.");
      setAccount(null);
      setMode("login");
      setName("");
      setPassword("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not sign out. Please try again.");
    }
  }

  if (loading) {
    return <main className="account-loading"><span className="loading-mark">mc<span>eat</span><i>.</i></span><p>Getting your table ready...</p></main>;
  }

  if (account) {
    return (
      <main className="account-page">
        <header className="account-header">
          <Link className="wordmark" href="/">mc<span>eat</span><i>.</i></Link>
          <Link className="account-home-link" href="/">Back to the menu ↗</Link>
        </header>
        <section className="account-content">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR MCEAT PROFILE</div>
          <div className="account-title-row">
            <div><h1>Hey, <span className="serif-word">{account.customer.name.split(" ")[0]}.</span></h1><p>Your favorite orders, all in one place.</p></div>
            <button className="account-logout" onClick={logout}>Sign out <span>↗</span></button>
          </div>
          {error && <p className="account-error" role="alert">{error}</p>}
          <section className="profile-card">
            <span className="profile-avatar" aria-hidden="true">{account.customer.name.slice(0, 1).toUpperCase()}</span>
            <div><span className="detail-label">YOUR PROFILE</span><strong>{account.customer.name}</strong><a href={`mailto:${account.customer.email}`}>{account.customer.email}</a></div>
            <span className="profile-since">A McEat regular since {formatDate(account.customer.createdAt)}</span>
          </section>
          <section className="account-orders">
            <div className="orders-heading"><div><h2>Your orders <span>{account.orders.length}</span></h2><p>Good food is always worth remembering.</p></div></div>
            {account.orders.length === 0 ? (
              <div className="account-empty"><span>✳</span><h3>Your next favorite is waiting.</h3><p>Place an order while signed in and it’ll show up here.</p><Link className="button button-red" href="/#menu">Explore the menu <span className="button-arrow">↗</span></Link></div>
            ) : (
              <div className="account-order-list">
                {account.orders.map((order) => (
                  <article className="account-order-card" key={order.id}>
                    <div className="account-order-top"><div><span className="detail-label">ORDER</span><strong>#{order.id.toString().padStart(4, "0")}</strong><time>{formatDate(order.createdAt)}</time></div><span className={`order-status status-${order.status}`}>{order.status}</span></div>
                    <div className="account-order-items">{order.items.map((item) => <p key={item.id}><strong>{item.quantity}×</strong> {item.name}</p>)}</div>
                    <div className="account-order-total"><span>Total</span><strong>{money(order.total)}</strong></div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
        <footer className="account-footer"><Link className="wordmark" href="/">mc<span>eat</span><i>.</i></Link><span>Made fresh. Made for you. © McEat.</span></footer>
      </main>
    );
  }

  return (
    <main className="account-auth-page">
      <header className="account-auth-header">
        <Link className="wordmark" href="/">mc<span>eat</span><i>.</i></Link>
        <Link className="account-home-link" href="/">Back to the menu ↗</Link>
      </header>
      <div className="account-auth-layout">
        <section className="account-auth-intro">
          <div className="eyebrow"><span className="eyebrow-line" /> GOOD TO SEE YOU</div>
          <h1>Your table.<br />Your <span className="serif-word">favorites.</span></h1>
          <p>Make yourself at home. Create an account to keep your orders close and your next great meal even closer.</p>
          <div className="account-perks"><span>✳ Your order history, always handy</span><span>✳ Faster checkout next time</span><span>✳ Made for McEat regulars</span></div>
        </section>
        <section className="account-form-card">
          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button role="tab" aria-selected={mode === "register"} className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }}>Create account</button>
            <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button>
          </div>
          <h2>{mode === "register" ? "Come on in." : "Welcome back."}</h2>
          <p>{mode === "register" ? "A little profile makes ordering easy." : "Your McEat favorites are right where you left them."}</p>
          <form className="account-form" onSubmit={submit}>
            {mode === "register" && <label>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required placeholder="What should we call you?" /></label>}
            <label>Email address<input autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required placeholder="you@email.com" /></label>
            <label>Password<input autoComplete={mode === "register" ? "new-password" : "current-password"} type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={mode === "register" ? 1 : undefined} maxLength={128} required placeholder={mode === "register" ? "At least 10 characters" : "Your password"} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-red checkout-button" disabled={submitting}>{submitting ? "One second..." : mode === "register" ? "Create my account" : "Sign in"} <span className="button-arrow">↗</span></button>
          </form>
          <span className="account-form-footnote">We’ll only use your email for your account and order updates.</span>
        </section>
      </div>
      <footer className="account-footer"><Link className="wordmark" href="/">mc<span>eat</span><i>.</i></Link><span>Made fresh. Made for you. © McEat.</span></footer>
    </main>
  );
}
