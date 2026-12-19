import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

const cookieName = "mceat_admin";
const sessionLifetimeSeconds = 60 ;

function getSecret(): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET ??
    (process.env.NODE_ENV === "production"
      ? ""
      : "mceat-local-development-session-secret");
  if (!secret) throw new Error("ADMIN_SESSION_SECRET must be set in production.");
  return secret;
}

function sign(timestamp: string): string {
  return createHmac("sha256", getSecret()).update(`admin:${timestamp}`).digest("hex");
}

export function credentialsMatch(username: string, password: string): boolean {
  const expectedUsername =
    process.env.ADMIN_USERNAME ?? (process.env.NODE_ENV === "production" ? "" : "admin");
  const expectedPassword =
    process.env.ADMIN_PASSWORD ?? (process.env.NODE_ENV === "production" ? "" : "Ramin");

  return (
    expectedUsername !== "" &&
    expectedPassword !== "" &&
    username === expectedUsername &&
    password === expectedPassword
  );
}

export function createAdminCookie(): string {
  const timestamp = `${Date.now()}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const value = `${timestamp}.${sign(timestamp)}`;
  return `${cookieName}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLifetimeSeconds}${secure}`;
}

export function clearAdminCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

export function isAdminRequest(request: NextRequest): boolean {
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return false;

  const [timestamp, signature] = token.split(".");
  if (!timestamp || !signature || !/^\d+$/.test(timestamp)) return false;

  const ageSeconds = (Date.now() - Number(timestamp)) / 1000;
  if (ageSeconds < 0 || ageSeconds > sessionLifetimeSeconds) return false;

  const expected = Buffer.from(sign(timestamp), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
