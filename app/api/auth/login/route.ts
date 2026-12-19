import { NextResponse } from "next/server";
import { findCustomerByEmail } from "@/lib/orders";
import { assertUserAuthConfigured, createCustomerCookie, verifyPassword } from "@/lib/user-auth";

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Please submit valid sign-in details." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password || email.length > 254 || password.length > 128) {
    return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  }

  try {
    assertUserAuthConfigured();
    const customer = await findCustomerByEmail(email);
    const valid = customer
      ? await verifyPassword(password, customer.passwordSalt, customer.passwordHash)
      : false;
    if (!customer || !valid) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }

    const response = NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        createdAt: customer.createdAt,
      },
    });
    response.headers.set("Set-Cookie", createCustomerCookie(customer.id));
    return response;
  } catch (error) {
    console.error("Could not sign in McEat customer:", error);
    return NextResponse.json({ error: "Sign-in is unavailable right now." }, { status: 500 });
  }
}
