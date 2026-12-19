import { NextResponse } from "next/server";
import {
  createCustomer,
  findCustomerById,
  isCustomerEmailTaken,
  isDuplicateCustomerEmail,
} from "@/lib/orders";
import { assertUserAuthConfigured, createCustomerCookie, hashPassword } from "@/lib/user-auth";

export async function POST(request: Request) {
  let body: { name?: unknown; email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { name?: unknown; email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Please submit valid registration details." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ error: "Name must be between 2 and 100 characters." }, { status: 400 });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 1 || password.length > 128) {
    return NextResponse.json({ error: "Use a password between 10 and 128 characters." }, { status: 400 });
  }
  if (await isCustomerEmailTaken(email)) {
    return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
  }

  try {
    assertUserAuthConfigured();
    const credentials = await hashPassword(password);
    const id = await createCustomer({
      name,
      email,
      passwordHash: credentials.hash,
      passwordSalt: credentials.salt,
    });
    const customer = await findCustomerById(id);
    if (!customer) throw new Error("New customer profile could not be loaded.");

    const response = NextResponse.json({ customer }, { status: 201 });
    response.headers.set("Set-Cookie", createCustomerCookie(id));
    return response;
  } catch (error) {
    if (isDuplicateCustomerEmail(error)) {
      return NextResponse.json({ error: "An account with that email already exists." }, { status: 409 });
    }
    console.error("Could not register McEat customer:", error);
    return NextResponse.json({ error: "Account registration is unavailable right now." }, { status: 500 });
  }
}
