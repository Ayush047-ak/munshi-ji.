import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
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
    req.cookies.get("munshi_persona")?.value;
  const activePersonaId = getValidPersonaId(db, requested);
  const activePersona =
    db.personas.find((p) => p.id === activePersonaId) ?? db.personas[0];

  return NextResponse.json({
    activePersona,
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
    disputes: db.disputes,
    auditLogs: db.auditLogs.slice(-20).reverse(),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SwitchPersonaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid persona selection." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const validId = getValidPersonaId(db, parsed.data.personaId);
    const res = NextResponse.json({ activePersonaId: validId });
    res.cookies.set("munshi_persona", validId, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to switch persona." },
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
  res.cookies.set("munshi_persona", db.personas[0]?.id ?? "raju", {
    path: "/",
    sameSite: "lax",
  });
  return res;
}
