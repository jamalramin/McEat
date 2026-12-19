import { NextRequest, NextResponse } from "next/server";
import { createOrder, findCustomerById, type OrderLine } from "@/lib/orders";
import { menu } from "@/lib/menu";
import { sendOrderConfirmation } from "@/lib/email";
import { getCustomerId } from "@/lib/user-auth";

type OrderRequest = {
  customerName?: unknown;
  phone?: unknown;
  email?: unknown;
  address?: unknown;
  notes?: unknown;
  items?: unknown;
};

function text(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= maxLength ? trimmed : null;
}

export async function POST(request: NextRequest) {
  let body: OrderRequest;
  try {
    body = (await request.json()) as OrderRequest;
  } catch {
    return NextResponse.json({ error: "Please submit a valid order." }, { status: 400 });
  }

  const customerName = text(body.customerName, 100);
  const phone = text(body.phone, 40);
  const address = text(body.address, 300);
  const email = body.email === undefined || body.email === "" ? "" : text(body.email, 150);
  const notes = body.notes === undefined || body.notes === "" ? "" : text(body.notes, 500);

  if (!customerName || !phone || !address || email === null || notes === null) {
    return NextResponse.json(
      { error: "Name, phone, and delivery address are required." },
      { status: 400 },
    );
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > menu.length) {
    return NextResponse.json({ error: "Your cart is empty or invalid." }, { status: 400 });
  }

  const lines: OrderLine[] = [];
  for (const rawItem of body.items) {
    if (typeof rawItem !== "object" || rawItem === null) {
      return NextResponse.json({ error: "An item in your cart is invalid." }, { status: 400 });
    }
    const item = rawItem as { id?: unknown; quantity?: unknown };
    const product = menu.find((entry) => entry.id === item.id);
    if (
      !product ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 20 ||
      lines.some((line) => line.id === product.id)
    ) {
      return NextResponse.json({ error: "An item in your cart is invalid." }, { status: 400 });
    }
    lines.push({ id: product.id, name: product.name, price: product.price, quantity: item.quantity });
  }

  try {
    const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const customerId = getCustomerId(request);
    const customer = customerId ? await findCustomerById(customerId) : null;
    const orderId = await createOrder({
      customerName,
      phone,
      email: email ?? "",
      address,
      notes: notes ?? "",
      items: lines,
      total,
      customerId: customer?.id ?? null,
    });
    const emailResult = email
      ? await sendOrderConfirmation({
          orderId,
          customerName,
          email,
          items: lines,
          total,
        })
      : null;

    if (emailResult && !emailResult.sent && emailResult.reason === "not_configured") {
      console.warn("Order was saved, but SMTP is not configured; no confirmation email was sent.");
    }

    return NextResponse.json(
      {
        orderId,
        emailSent: emailResult?.sent ?? null,
        emailMessage: !emailResult
          ? null
          : emailResult.sent
            ? `Confirmation sent to ${email}.`
            : emailResult.reason === "not_configured"
              ? "Your order is in the kitchen, but email confirmation is not configured yet."
              : "Your order is in the kitchen, but we couldn't send the confirmation email.",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Could not save restaurant order:", error);
    return NextResponse.json({ error: "We couldn't place your order. Please try again." }, { status: 500 });
  }
}
