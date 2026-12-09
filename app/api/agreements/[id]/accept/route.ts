import { NextRequest, NextResponse } from "next/server";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDatabase();
  const activeId = getValidPersonaId(
    db,
    req.cookies.get("munshi_persona")?.value
  );
  const actor = db.personas.find((p) => p.id === activeId)!;
  const agreement = db.privateAgreements.find((a) => a.id === id);

  if (!agreement) {
    return NextResponse.json(
      { error: "Agreement not found." },
      { status: 404 }
    );
  }

  const now = new Date().toISOString();
  const ver = agreement.currentVersion;

  if (activeId === agreement.lenderOrSponsorId) {
    if (ver.lenderOrSponsorAcceptedAt) {
      return NextResponse.json(
        { error: "Lender / Sponsor has already accepted this version." },
        { status: 400 }
      );
    }
    ver.lenderOrSponsorAcceptedAt = now;
  } else if (activeId === agreement.borrowerId) {
    if (ver.borrowerAcceptedAt) {
      return NextResponse.json(
        { error: "Borrower has already accepted this version." },
        { status: 400 }
      );
    }
    ver.borrowerAcceptedAt = now;
  } else {
    return NextResponse.json(
      { error: "You are not a party to this agreement." },
      { status: 403 }
    );
  }

  if (ver.lenderOrSponsorAcceptedAt && ver.borrowerAcceptedAt) {
    agreement.status = "active";
  }

  db.auditLogs.push({
    id: `audit-${Date.now()}`,
    actorName: actor.fullName,
    entityType: "private_agreement",
    entityId: agreement.id,
    action: "party_accepted",
    summary: `${actor.fullName} accepted v${ver.versionNumber} of "${agreement.title}". Status: ${agreement.status}.`,
    createdAt: now,
  });

  writeDatabase(db);
  return NextResponse.json({ agreement });
}
