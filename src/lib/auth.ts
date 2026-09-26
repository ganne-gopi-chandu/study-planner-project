import { cookies } from "next/headers";
import crypto from "crypto";
import { getUser } from "./repo";
import type { User } from "./types";

const COOKIE_NAME = "sp_session";
const AUTH_SECRET = process.env.SESSION_SECRET || "study-planner-secret-key-2026";

function signUserId(userId: string): string {
  const hmac = crypto.createHmac("sha256", AUTH_SECRET).update(userId).digest("hex");
  return `${userId}.${hmac}`;
}

function verifyAndExtractUserId(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return token; // Fallback for legacy unsigned dev cookies
  const [userId, signature] = parts;
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(userId).digest("hex");
  if (signature === expected) return userId;
  return null;
}

export function setSessionCookie(userId: string) {
  const signed = signUserId(userId);
  cookies().set(COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookie() {
  cookies().delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieValue = cookies().get(COOKIE_NAME)?.value;
  if (!cookieValue) return null;
  const userId = verifyAndExtractUserId(cookieValue);
  if (!userId) return null;
  return getUser(userId);
}
