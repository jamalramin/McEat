import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { listOrders, updateOrderStatus, type OrderStatus } from "@/lib/orders";

const statuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Please sign in to view orders." }, { status: 401 });
  }

  try {
    return NextResponse.json({ orders: await listOrders() });
  } catch (error) {
    console.error("Could not load restaurant orders:", error);
    return NextResponse.json({ error: "Orders could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Please sign in to manage orders." }, { status: 401 });
  }

  let body: { id?: unknown; status?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid order update." }, { status: 400 });
  }
  if (
    typeof body.id !== "number" ||
    !Number.isInteger(body.id) ||
    typeof body.status !== "string" ||
    !statuses.includes(body.status as OrderStatus)
  ) {
    return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
  }

  try {
    const updated = await updateOrderStatus(body.id, body.status as OrderStatus);
    if (!updated) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ updated: true });
  } catch (error) {
    console.error("Could not update restaurant order:", error);
    return NextResponse.json({ error: "Order status could not be updated." }, { status: 500 });
  }
}
