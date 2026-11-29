import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";

const cookieName = "dla_admin";
const ttl = 60 * 60 * 12;

function sign(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is required");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function configured() { return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET); }

export function validPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !process.env.ADMIN_SESSION_SECRET) return false;
  const a = Buffer.from(sign(input));
  const b = Buffer.from(sign(expected));
  return timingSafeEqual(a, b);
}

export async function login() {
  const expires = Math.floor(Date.now() / 1000) + ttl;
  const value = `${expires}.${sign(String(expires))}`;
  (await cookies()).set(cookieName, value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: ttl });
}

export async function logout() { (await cookies()).delete(cookieName); }

export async function isAdmin() {
  if (!configured()) return false;
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) return false;
  const [expiry, signature] = value.split(".");
  if (!expiry || !signature || Number(expiry) < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(expiry));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = (await headers()).get("host");
  try { return new URL(origin).host === host; } catch { return false; }
}
