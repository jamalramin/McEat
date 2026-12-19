import "server-only";
import { randomBytes, scrypt, timingSafeEqual, createHmac } from "node:crypto";
import type { NextRequest } from "next/server";

const cookieName = "mceat_customer";
const sessionLifetimeSeconds = 60;
const developmentSecret = "mceat-local-development-customer-secret";

function getSecret(): string {
  const secret =
    process.env.AUTH_SESSION_SECRET ??
    (process.env.NODE_ENV === "production" ? "" : developmentSecret);
  if (!secret) throw new Error("AUTH_SESSION_SECRET must be set in production.");
  return secret;
}

export function assertUserAuthConfigured(): void {
  getSecret();
}

function sign(payload: string): string {
  return createHmac("sha256", getSecret()).update(`customer:${payload}`).digest("hex");
}

function derivePassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = randomBytes(16).toString("hex");
  const hash = await derivePassword(password, salt);
  return { hash: hash.toString("hex"), salt };
}

export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  const expected = Buffer.from(expectedHash, "hex");
  const actual = await derivePassword(password, salt);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createCustomerCookie(customerId: number): string {
  const timestamp = `${Date.now()}`;
  const payload = `${customerId}.${timestamp}`;
  const value = `${payload}.${sign(payload)}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionLifetimeSeconds}${secure}`;
}

export function clearCustomerCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}

export function getCustomerId(request: NextRequest): number | null {
  if (process.env.NODE_ENV === "production" && !process.env.AUTH_SESSION_SECRET) return null;
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return null;

  const [customerId, timestamp, signature] = token.split(".");
  if (!customerId || !timestamp || !signature || !/^\d+$/.test(customerId) || !/^\d+$/.test(timestamp)) {
    return null;
  }
  const id = Number(customerId);
  const ageSeconds = (Date.now() - Number(timestamp)) / 1000;
  if (!Number.isSafeInteger(id) || id < 1 || ageSeconds < 0 || ageSeconds >= sessionLifetimeSeconds) {
    return null;
  }

  const expected = Buffer.from(sign(`${customerId}.${timestamp}`), "hex");
  const actual = Buffer.from(signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? id : null;
}
