import { NextRequest, NextResponse } from "next/server";
import { clearCustomerCookie, getCustomerId } from "@/lib/user-auth";
import { findCustomerById } from "@/lib/orders";

export async function GET(request: NextRequest) {
  const customerId = getCustomerId(request);
  const customer = customerId ? await findCustomerById(customerId) : null;
  return NextResponse.json({ customer });
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.headers.set("Set-Cookie", clearCustomerCookie());
  return response;
}
