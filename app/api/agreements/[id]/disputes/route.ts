import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const CreateDisputeSchema = z.object({
  category: z.string().min(2).max(80),
  description: z.string().min(10).max(500),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = CreateDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please provide a category and clear description (at least 10 characters).",
        },
        { status: 400 }
      );
    }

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

    if (
      activeId !== agreement.borrowerId &&
      activeId !== agreement.lenderOrSponsorId
    ) {
      return NextResponse.json(
        { error: "Only parties to this agreement can raise a dispute." },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    const dispute = {
      id: `disp-${Date.now()}`,
      agreementId: agreement.id,
      raisedById: actor.id,
      raisedByName: actor.fullName,
      category: parsed.data.category.trim(),
      description: parsed.data.description.trim(),
      status: "open" as const,
      createdAt: now,
    };

    agreement.status = "disputed";
    db.disputes.unshift(dispute);
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "dispute",
      entityId: agreement.id,
      action: "dispute_raised",
      summary: `${actor.fullName} raised a structured dispute (${dispute.category}) on "${agreement.title}".`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ dispute, agreement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to record dispute." },
      { status: 500 }
    );
  }
}
