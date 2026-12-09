import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getSessionUserIdFromRequest,
  setSessionCookie,
} from "@/lib/auth/session";
import {
  ensureUserRecords,
  getValidPersonaId,
  readDatabase,
  resetDatabase,
} from "@/lib/store/munshiStore";

const SwitchPersonaSchema = z.object({
  personaId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  const db = readDatabase();
  const requested =
    req.nextUrl.searchParams.get("personaId") ||
    getSessionUserIdFromRequest(req);
  const activePersonaId = getValidPersonaId(db, requested);
  ensureUserRecords(db, activePersonaId);
  const activePersona =
    db.personas.find((p) => p.id === activePersonaId) ?? db.personas[0];

  const userNotifications = db.notifications.filter(
    (n) => n.userId === activePersonaId
  );

  return NextResponse.json({
    activePersona,
    // Public directory exposes only id/name/email/roleLabel for known-party lookup, never credit data
    knownContacts: db.personas.map((p) => ({
      id: p.id,
      fullName: p.fullName,
      email: p.email,
      roleLabel: p.roleLabel,
      preferredLanguage: p.preferredLanguage,
      creditSegment: p.creditSegment,
      isEvaluatorDemo: p.isEvaluatorDemo,
    })),
    personas: db.personas,
    creditProfile: db.creditProfiles[activePersonaId],
    creditStartProgress: db.creditStartProgress[activePersonaId],
    cibilAnalysis: db.cibilAnalysis[activePersonaId],
    kundaliSharing: db.kundaliSharing[activePersonaId],
    purchaseRequests: db.purchaseRequests.filter(
      (pr) =>
        pr.requesterId === activePersonaId || pr.sponsorId === activePersonaId
    ),
    privateAgreements: db.privateAgreements.filter(
      (ag) =>
        ag.borrowerId === activePersonaId ||
        ag.lenderOrSponsorId === activePersonaId
    ),
    disputes: db.disputes.filter((d) =>
      db.privateAgreements.some(
        (ag) =>
          ag.id === d.agreementId &&
          (ag.borrowerId === activePersonaId ||
            ag.lenderOrSponsorId === activePersonaId)
      )
    ),
    auditLogs: db.auditLogs.slice(-25).reverse(),
    notifications: userNotifications,
    unreadNotifications: userNotifications.filter((n) => !n.read).length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SwitchPersonaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid account selection." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const validId = getValidPersonaId(db, parsed.data.personaId);
    const res = NextResponse.json({ activePersonaId: validId });
    setSessionCookie(res, validId);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to switch account." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const db = resetDatabase();
  const res = NextResponse.json({
    reset: true,
    activePersonaId: db.personas[0]?.id ?? "raju",
  });
  setSessionCookie(res, db.personas[0]?.id ?? "raju");
  return res;
}
