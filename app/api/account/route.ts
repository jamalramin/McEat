import { NextRequest, NextResponse } from "next/server";
import { findCustomerById, listCustomerOrders } from "@/lib/orders";
import { getCustomerId } from "@/lib/user-auth";

export async function GET(request: NextRequest) {
  const customerId = getCustomerId(request);
  if (!customerId) {
    return NextResponse.json({ error: "Please sign in to view your account." }, { status: 401 });
  }

  try {
    const customer = await findCustomerById(customerId);
    if (!customer) {
      return NextResponse.json({ error: "Customer account was not found." }, { status: 404 });
    }
    return NextResponse.json({ customer, orders: await listCustomerOrders(customerId) });
  } catch (error) {
    console.error("Could not load McEat customer account:", error);
    return NextResponse.json({ error: "Your account could not be loaded." }, { status: 500 });
  }
}
