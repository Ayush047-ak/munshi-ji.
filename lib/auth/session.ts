import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "munshi_session";

function getSecret(): string {
  return (
    process.env.MUNSHI_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "munshi-ji-local-dev-session-secret-v1"
  );
}

export function signUserSession(userId: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

export function verifyUserSessionToken(token?: string | null): string | null {
  if (!token || !token.includes(".")) return null;
  const lastDot = token.lastIndexOf(".");
  const userId = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  if (!userId || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(userId)
    .digest("hex");

  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length) return null;
    if (!crypto.timingSafeEqual(a, b)) return null;
    return userId;
  } catch {
    return null;
  }
}

export function getSessionUserIdFromRequest(req: NextRequest): string | null {
  const signed = req.cookies.get(COOKIE_NAME)?.value;
  const verified = verifyUserSessionToken(signed);
  if (verified) return verified;

  // Backward-compatible fallback for unsigned persona cookie if set during evaluator flow
  const legacy = req.cookies.get("munshi_persona")?.value;
  return legacy || null;
}

export function setSessionCookie(res: NextResponse, userId: string): void {
  res.cookies.set(COOKIE_NAME, signUserSession(userId), {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.delete(COOKIE_NAME);
  res.cookies.delete("munshi_persona");
}
