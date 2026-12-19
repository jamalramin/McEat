import { NextResponse } from "next/server";
import { createAdminCookie, credentialsMatch } from "@/lib/admin-auth";

export async function POST(request: Request) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { username?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid login details." }, { status: 400 });
  }

  if (typeof body.username !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
  }
  if (!credentialsMatch(body.username, body.password)) {
    return NextResponse.json({ error: "That username or password doesn't look right." }, { status: 401 });
  }

  try {
    const response = NextResponse.json({ authenticated: true });
    response.headers.set("Set-Cookie", createAdminCookie());
    return response;
  } catch (error) {
    console.error("Could not create admin session:", error);
    return NextResponse.json({ error: "Admin authentication is not configured." }, { status: 500 });
  }
}
