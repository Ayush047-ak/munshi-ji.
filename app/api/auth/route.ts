import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearSessionCookie,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  ensureUserRecords,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const RegisterSchema = z.object({
  action: z.literal("register"),
  fullName: z.string().min(2).max(80),
  email: z.string().email().max(120),
  preferredLanguage: z.enum(["en", "hi", "mr", "te", "bn"]).default("en"),
});

const LoginSchema = z.object({
  action: z.literal("login"),
  identifier: z.string().min(2).max(120),
});

const LogoutSchema = z.object({
  action: z.literal("logout"),
});

const AuthBodySchema = z.union([RegisterSchema, LoginSchema, LogoutSchema]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = AuthBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid account request.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.action === "logout") {
      const res = NextResponse.json({ signedOut: true });
      clearSessionCookie(res);
      return res;
    }

    const db = readDatabase();

    if (data.action === "login") {
      const needle = data.identifier.trim().toLowerCase();
      const user = db.personas.find(
        (p) => p.id.toLowerCase() === needle || p.email.toLowerCase() === needle
      );
      if (!user) {
        return NextResponse.json(
          { error: "No account found for that email or user ID." },
          { status: 404 }
        );
      }
      ensureUserRecords(db, user.id);
      writeDatabase(db);

      const res = NextResponse.json({ user });
      setSessionCookie(res, user.id);
      return res;
    }

    // Register new separate user account
    const emailNorm = data.email.trim().toLowerCase();
    const existing = db.personas.find(
      (p) => p.email.toLowerCase() === emailNorm
    );
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const id = `usr-${Date.now()}`;
    const newUser = {
      id,
      fullName: data.fullName.trim(),
      email: emailNorm,
      roleLabel: "Registered Member",
      preferredLanguage: data.preferredLanguage,
      creditSegment: "no_history" as const,
      isEvaluatorDemo: false,
    };

    db.personas.push(newUser);
    ensureUserRecords(db, id);
    writeDatabase(db);

    const res = NextResponse.json({ user: newUser }, { status: 201 });
    setSessionCookie(res, id);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to complete authentication request." },
      { status: 500 }
    );
  }
}
