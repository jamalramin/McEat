"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { categories, menu, type MenuItem } from "@/lib/menu";
import { ThemeToggle } from "@/components/theme-provider";

type CartLine = { id: string; quantity: number };
type CustomerDetails = { customerName: string; phone: string; email: string; address: string; notes: string };
type SignedInCustomer = { name: string; email: string };

const money = (amount: number) => `$${amount.toFixed(2)}`;
const imageUrl = (image: string, width = 720) =>
  `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;

export default function Home() {
  const [category, setCategory] = useState<(typeof categories)[number]>("All");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderId, setOrderId] = useState<number | null>(null);
  const [orderCustomer, setOrderCustomer] = useState("");
  const [orderEmailMessage, setOrderEmailMessage] = useState("");
  const [signedInCustomer, setSignedInCustomer] = useState<SignedInCustomer | null>(null);
  const [details, setDetails] = useState<CustomerDetails>({
    customerName: "",
    phone: "",
    email: "",
    address: "",
    notes: "",
  });

  const visibleMenu = category === "All" ? menu : menu.filter((item) => item.category === category);
  const cartItems = cart.flatMap((line) => {
    const item = menu.find((entry) => entry.id === line.id);
    return item ? [{ ...item, quantity: line.quantity }] : [];
  });
  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cartItems],
  );
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        const result = (await response.json()) as { customer?: SignedInCustomer | null };
        if (!response.ok) throw new Error("Could not check customer session.");
        return result.customer ?? null;
      })
      .then((customer) => {
        if (!active || !customer) return;
        setSignedInCustomer(customer);
        setDetails((current) => ({
          ...current,
          customerName: current.customerName || customer.name,
          email: current.email || customer.email,
        }));
      })
      .catch((error: unknown) => {
        console.error("Could not check customer session:", error);
      });
    return () => {
      active = false;
    };
  }, []);

  function addToCart(item: MenuItem) {
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      if (existing) {
        if (existing.quantity >= 20) return current;
        return current.map((line) =>
          line.id === item.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, { id: item.id, quantity: 1 }];
    });
  }

  function changeQuantity(id: string, delta: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.id === id
            ? { ...line, quantity: Math.min(20, line.quantity + delta) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  }

  async function placeOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setOrderError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, items: cart }),
      });
      const result = (await response.json()) as {
        orderId?: number;
        error?: string;
        emailMessage?: string | null;
      };
      if (!response.ok || !result.orderId) {
        setOrderError(result.error ?? "We couldn't place your order. Please try again.");
        return;
      }
      setOrderId(result.orderId);
      setOrderCustomer(details.customerName);
      setOrderEmailMessage(
        result.emailMessage ??
          (details.email
            ? "Your order is in the kitchen, but the confirmation email could not be sent."
            : "No email address was provided for a confirmation."),
      );
      setCart([]);
      setDetails({ customerName: "", phone: "", email: "", address: "", notes: "" });
    } catch {
      setOrderError("We couldn't connect to the kitchen. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="topline">
        <span>GOOD FOOD. GOOD MOOD. EVERY DAY.</span>
        <span className="topline-right"><span className="open-dot" /> OPEN TODAY · 11AM—10PM</span>
      </div>
      <header className="site-header">
        <a className="wordmark" href="#" aria-label="McEat home">
          mc<span>eat</span><i>.</i>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#menu">The menu</a>
          <a href="#story">Our story</a>
          <a href="#visit">Find us</a>
          <Link href="/account">{signedInCustomer ? "My profile" : "My account"}</Link>
        </nav>
        <ThemeToggle />
        <button className="button button-dark header-order" onClick={() => setCartOpen(true)}>
          Order now <span className="button-arrow">↗</span>
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR NEW FAVORITE SPOT</div>
            <h1>Big flavor.<br />No <span className="serif-word">shortcuts.</span></h1>
            <p className="hero-description">
              The kind of food you think about on the way home. Smashed fresh, stacked high,
              and always made with a little extra love.
            </p>
            <div className="hero-actions">
              <a className="button button-red" href="#menu">Explore the menu <span className="button-arrow">↘</span></a>
              <div className="review-note"><span className="review-stars">★★★★★</span><span>4.9 / 5 <small>from our regulars</small></span></div>
            </div>
            <div className="hero-stats">
              <div><strong>100%</strong><span>made to order</span></div>
              <div><strong>15 min</strong><span>to your table</span></div>
              <div><strong>Good food</strong><span>made with feeling</span></div>
            </div>
            <span className="hero-scribble" aria-hidden="true">really, really good</span>
          </div>
          <div className="hero-photo">
            <div className="hero-image" role="img" aria-label="Freshly made burger with crispy fries" />
            <div className="hero-stamp"><span>FRESH<br />OFF THE<br />GRILL</span><b>✳</b></div>
            <div className="hero-photo-note"><span className="note-dot" /> MADE FRESH, NEVER FROZEN</div>
          </div>
        </section>

        <div className="ticker" aria-label="Our promise">
          <div className="ticker-track">
            {Array.from({ length: 4 }, (_, index) => (
              <span key={index}>SMASHED FRESH <b>✳</b> SAUCED WITH LOVE <b>✳</b> GOOD TIMES, GUARANTEED <b>✳</b></span>
            ))}
          </div>
        </div>

        <section className="menu-section section-wrap" id="menu">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> THE GOOD STUFF</div>
              <h2>Made for <span className="serif-word">cravings.</span></h2>
            </div>
            <p>Big, comforting, can’t-stop-thinking-about-it food.<br />Everything’s made fresh, just for you.</p>
          </div>
          <div className="category-tabs" role="group" aria-label="Filter menu by category">
            {categories.map((item) => (
              <button
                className={`category-tab${category === item ? " active" : ""}`}
                key={item}
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
              >
                {item}
              </button>
            ))}
            <span className="menu-count">{visibleMenu.length} GOOD THINGS</span>
          </div>
          <div className="menu-grid">
            {visibleMenu.map((item) => (
              <article className="menu-card" key={item.id}>
                <div
                  className="menu-card-photo"
                  style={{ backgroundImage: `url("${imageUrl(item.image)}")` }}
                  role="img"
                  aria-label={item.name}
                >
                  {item.badge && <span className={`food-badge${item.badge === "A little spicy" ? " badge-spicy" : ""}`}>{item.badge}</span>}
                  <span className="menu-index">0{menu.indexOf(item) + 1}</span>
                </div>
                <div className="menu-card-info">
                  <div className="menu-title-row"><h3>{item.name}</h3><span>{money(item.price)}</span></div>
                  <p>{item.description}</p>
                  <button className="add-button" onClick={() => addToCart(item)} aria-label={`Add ${item.name} to cart`}>
                    <span>+</span> Add to order
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="story-section" id="story">
          <div className="story-photo" role="img" aria-label="A table filled with good food" />
          <div className="story-copy">
            <div className="eyebrow eyebrow-light"><span className="eyebrow-line" /> A LITTLE ABOUT US</div>
            <h2>We believe a<br />great meal can<br /><span className="serif-word">make your day.</span></h2>
            <p>
              McEat started with one simple idea: make the kind of food you want to share.
              Fresh ingredients, recipes with a little personality, and a warm welcome every
              single time. Nothing fancy. Just really good food, made right.
            </p>
            <a href="#visit" className="story-link">Come say hello <span>↗</span></a>
            <span className="story-doodle" aria-hidden="true">made with love ♡</span>
          </div>
        </section>

        <section className="visit-section section-wrap" id="visit">
          <div className="visit-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> COME ON OVER</div>
              <h2>Find your <span className="serif-word">happy place.</span></h2>
            </div>
            <p>We’ll save you a seat.<br />Or bring the good stuff to your door.</p>
          </div>
          <div className="visit-cards">
            <div className="visit-card visit-address">
              <span className="visit-number">01 / THE SPOT</span>
              <div className="visit-icon">⌖</div>
              <h3>Come on in</h3>
              <p>123 Market Street<br />Your City, ST 00000</p>
              <span className="visit-note">A sample address — update with your restaurant location.</span>
            </div>
            <div className="visit-card">
              <span className="visit-number">02 / THE HOURS</span>
              <div className="visit-icon">◷</div>
              <h3>We’re here for you</h3>
              <p>Monday—Thursday <span>11am—9pm</span><br />Friday—Sunday <span>11am—10pm</span></p>
              <span className="visit-note">Dine in, take out, or stay in.</span>
            </div>
            <div className="visit-card visit-order-card">
              <span className="visit-number">03 / YOUR PLACE</span>
              <div className="visit-icon">↗</div>
              <h3>Good food, delivered</h3>
              <p>Your couch called.<br />It wants a burger.</p>
              <button className="text-link" onClick={() => setCartOpen(true)}>Order for pickup or delivery <span>↗</span></button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark footer-wordmark" href="#">mc<span>eat</span><i>.</i></a>
        <span>Made fresh. Made for you. © McEat.</span>
        <a href="/admin" className="admin-link">Staff sign in <span>↗</span></a>
      </footer>

      <button className="cart-fab" onClick={() => setCartOpen(true)} aria-label={`Open order cart, ${itemCount} items`}>
        <span className="cart-icon">▱</span><span>Your order</span><b>{itemCount}</b>
      </button>

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCartOpen(false);
        }}>
          <aside className="cart-drawer" aria-label="Your order" aria-modal="true" role="dialog">
            <div className="drawer-header">
              <div><span className="eyebrow"><span className="eyebrow-line" /> YOUR ORDER</span><h2>{orderId ? "You’re all set!" : "Let’s make it a meal."}</h2></div>
              <button className="close-button" onClick={() => { setCartOpen(false); setOrderId(null); }} aria-label="Close cart">×</button>
            </div>
            {orderId ? (
              <div className="order-success">
                <span className="success-icon">✓</span>
                <h3>Order #{orderId} is in the kitchen.</h3>
                <p>Thanks, {orderCustomer || "friend"}! We’ve got your order and will get cooking. See you soon.</p>
                <p className="email-confirmation" role="status">{orderEmailMessage}</p>
                <button className="button button-dark" onClick={() => { setCartOpen(false); setOrderId(null); }}>Back to the good stuff <span className="button-arrow">↗</span></button>
              </div>
            ) : (
              <>
                <div className="drawer-items">
                  {cartItems.length === 0 ? (
                    <div className="empty-cart"><span>✳</span><p>Your cart’s looking a little hungry.</p><button className="text-link" onClick={() => setCartOpen(false)}>Find something delicious ↗</button></div>
                  ) : cartItems.map((item) => (
                    <div className="cart-line" key={item.id}>
                      <div className="cart-line-photo" style={{ backgroundImage: `url("${imageUrl(item.image, 180)}")` }} />
                      <div className="cart-line-main"><strong>{item.name}</strong><span>{money(item.price)}</span><div className="quantity-control">
                        <button onClick={() => changeQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`}>−</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => changeQuantity(item.id, 1)} aria-label={`Add one ${item.name}`}>+</button>
                      </div></div>
                      <strong className="line-total">{money(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
                <div className="drawer-total"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                <p className="delivery-note">Delivery details next. No payment is collected online.</p>
                <form className="checkout-form" onSubmit={placeOrder}>
                  <label>Your name<input value={details.customerName} onChange={(event) => setDetails({ ...details, customerName: event.target.value })} maxLength={100} required placeholder="What should we call you?" /></label>
                  <div className="form-row">
                    <label>Phone<input value={details.phone} onChange={(event) => setDetails({ ...details, phone: event.target.value })} maxLength={40} required type="tel" placeholder="(555) 000-0000" /></label>
                    <label>Email <span>optional</span><input value={details.email} onChange={(event) => setDetails({ ...details, email: event.target.value })} maxLength={150} type="email" placeholder="you@email.com" /></label>
                  </div>
                  <label>Delivery address<input value={details.address} onChange={(event) => setDetails({ ...details, address: event.target.value })} maxLength={300} required placeholder="Street, city, apartment" /></label>
                  <label>Anything we should know? <span>optional</span><textarea value={details.notes} onChange={(event) => setDetails({ ...details, notes: event.target.value })} maxLength={500} rows={2} placeholder="Allergies, gate code, extra napkins..." /></label>
                  {orderError && <p className="form-error" role="alert">{orderError}</p>}
                  <button className="button button-red checkout-button" type="submit" disabled={submitting || cartItems.length === 0}>
                    {submitting ? "Sending your order..." : `Place order · ${money(subtotal)}`} <span className="button-arrow">↗</span>
                  </button>
                </form>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
