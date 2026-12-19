"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type OrderLine = { id: string; name: string; price: number; quantity: number };
type OrderStatus = "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
type Order = {
  id: number;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  items: OrderLine[];
  total: number;
  status: OrderStatus;
  createdAt: string;
};

const statuses: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
const money = (amount: number) => `$${amount.toFixed(2)}`;

function formatTime(date: string) {
  const parsed = new Date(`${date.replace(" ", "T")}Z`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<Order[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busyOrder, setBusyOrder] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      if (response.status === 401) {
        setAuthenticated(false);
        return;
      }
      const result = (await response.json()) as { orders?: Order[]; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not load orders.");
      setOrders(result.orders ?? []);
      setAuthenticated(true);
      setError("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { cache: "no-store" })
      .then(async (response) => {
        const session = (await response.json()) as { authenticated?: boolean };
        if (!response.ok) throw new Error("Could not check admin session.");
        if (!session.authenticated) return null;
        const ordersResponse = await fetch("/api/admin/orders", { cache: "no-store" });
        if (ordersResponse.status === 401) return null;
        const result = (await ordersResponse.json()) as { orders?: Order[]; error?: string };
        if (!ordersResponse.ok) throw new Error(result.error ?? "Could not load orders.");
        return result.orders ?? [];
      })
      .then((loadedOrders) => {
        if (!active) return;
        if (loadedOrders === null) {
          setAuthenticated(false);
          return;
        }
        setOrders(loadedOrders);
        setAuthenticated(true);
      })
      .catch((issue: unknown) => {
        if (active) setError(issue instanceof Error ? issue.message : "Could not load orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not sign in.");
      setAuthenticated(true);
      setPassword("");
      await loadOrders();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not sign in.");
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
      setAuthenticated(false);
      setOrders([]);
    } catch {
      setError("Could not sign out. Please try again.");
    }
  }

  async function updateStatus(orderId: number, status: OrderStatus) {
    setBusyOrder(orderId);
    setError("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update order.");
      setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status } : order));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not update order.");
    } finally {
      setBusyOrder(null);
    }
  }

  const todayCount = orders.filter((order) => {
    const date = new Date(`${order.createdAt.replace(" ", "T")}Z`);
    return date.toDateString() === new Date().toDateString();
  }).length;
  const activeCount = orders.filter((order) => !["completed", "cancelled"].includes(order.status)).length;
  const revenue = orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0);

  if (loading && authenticated === null) {
    return <main className="admin-loading"><span className="loading-mark">mc<span>eat</span><i>.</i></span><p>Warming up the kitchen...</p></main>;
  }

  if (authenticated !== true) {
    return (
      <main className="admin-login-page">
        <Link className="admin-back-link" href="/">← Back to McEat</Link>
        <section className="login-card">
          <Link className="wordmark login-wordmark" href="/">mc<span>eat</span><i>.</i></Link>
          <div className="eyebrow"><span className="eyebrow-line" /> STAFF ONLY</div>
          <h1>Welcome <span className="serif-word">back.</span></h1>
          <p>Sign in to keep an eye on the good stuff.</p>
          <form onSubmit={login} className="login-form">
            <label>Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /></label>
            <label>Password<input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-red checkout-button" disabled={loading}>{loading ? "Signing in..." : "Sign in"} <span className="button-arrow">↗</span></button>
          </form>
          <span className="login-footnote">Your order book is private to the McEat team.</span>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <Link className="wordmark" href="/">mc<span>eat</span><i>.</i><small> / KITCHEN</small></Link>
        <div className="dashboard-actions">
          <Link href="/" className="dashboard-site-link">View website ↗</Link>
          <button className="signout-button" onClick={logout}>Sign out <span>↗</span></button>
        </div>
      </header>
      <div className="dashboard-content">
        <div className="dashboard-title">
          <div><div className="eyebrow"><span className="eyebrow-line" /> THE ORDER DESK</div><h1>Good morning, <span className="serif-word">McEat.</span></h1><p>Here’s what’s cooking today.</p></div>
          <button className="refresh-button" onClick={() => { setLoading(true); void loadOrders(); }} disabled={loading}><span>↻</span> {loading ? "Refreshing..." : "Refresh orders"}</button>
        </div>
        {error && <p className="dashboard-error" role="alert">{error}</p>}
        <div className="stat-grid">
          <article className="stat-card"><span>ORDERS TODAY</span><strong>{todayCount.toString().padStart(2, "0")}</strong><small>Since midnight</small></article>
          <article className="stat-card stat-card-green"><span>IN THE KITCHEN</span><strong>{activeCount.toString().padStart(2, "0")}</strong><small>Still in progress</small></article>
          <article className="stat-card stat-card-peach"><span>ORDER TOTAL</span><strong>{money(revenue)}</strong><small>All non-cancelled orders</small></article>
        </div>
        <section className="orders-section">
          <div className="orders-heading"><div><h2>Incoming orders <span>{orders.length}</span></h2><p>Every order, right from your customers.</p></div><span className="live-indicator"><i /> LIVE ORDER BOOK</span></div>
          {orders.length === 0 ? (
            <div className="no-orders"><span>✳</span><h3>No orders just yet.</h3><p>Your next great meal is just around the corner.</p></div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-card" key={order.id}>
                  <div className="order-card-top">
                    <div className="order-number"><span>ORDER</span><strong>#{order.id.toString().padStart(4, "0")}</strong><time>{formatTime(order.createdAt)}</time></div>
                    <div className="order-total"><span>TOTAL</span><strong>{money(order.total)}</strong></div>
                    <label className="status-field"><span>STATUS</span><select value={order.status} disabled={busyOrder === order.id} onChange={(event) => void updateStatus(order.id, event.target.value as OrderStatus)}>
                      {statuses.map((status) => <option value={status} key={status}>{status}</option>)}
                    </select></label>
                  </div>
                  <div className="order-details">
                    <div className="order-customer"><span className="detail-label">CUSTOMER</span><strong>{order.customerName}</strong><a href={`tel:${order.phone}`}>{order.phone}</a>{order.email && <a href={`mailto:${order.email}`}>{order.email}</a>}</div>
                    <div className="order-customer"><span className="detail-label">DELIVER TO</span><p>{order.address}</p></div>
                    <div className="order-customer order-items"><span className="detail-label">THE GOOD STUFF</span>{order.items.map((item) => <p key={item.id}><strong>{item.quantity}×</strong> {item.name}</p>)}</div>
                  </div>
                  {order.notes && <div className="order-notes"><span>NOTE FROM CUSTOMER</span><p>{order.notes}</p></div>}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      <footer className="dashboard-footer"><span>McEat Order Desk</span><span>Good food, in good hands.</span></footer>
    </main>
  );
}
