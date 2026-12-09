import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  getValidPersonaId,
  pushNotification,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const CreateDisputeSchema = z.object({
  category: z.string().min(2).max(80),
  description: z.string().min(10).max(500),
  evidenceNote: z.string().max(240).optional().default(""),
});

const RespondDisputeSchema = z.object({
  disputeId: z.string().min(1),
  response: z.string().min(5).max(500),
  status: z.enum(["under_review", "resolved"]),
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
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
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
      evidenceNote: parsed.data.evidenceNote.trim(),
      counterpartyResponse: null,
      respondedByName: null,
      respondedAt: null,
      status: "open" as const,
      createdAt: now,
    };

    agreement.status = "disputed";
    db.disputes.unshift(dispute);

    const otherPartyId =
      activeId === agreement.borrowerId
        ? agreement.lenderOrSponsorId
        : agreement.borrowerId;

    pushNotification(db, {
      userId: otherPartyId,
      type: "dispute_update",
      title: "Dispute Logged for Review",
      body: `${actor.fullName} logged a ${dispute.category} grievance on "${agreement.title}".`,
      linkHref: `/private-lending?agreementId=${agreement.id}`,
    });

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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = RespondDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide a clear response (min 5 characters)." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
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
        { error: "Access denied." },
        { status: 403 }
      );
    }

    const dispute = db.disputes.find(
      (d) => d.id === parsed.data.disputeId && d.agreementId === id
    );
    if (!dispute) {
      return NextResponse.json(
        { error: "Dispute record not found." },
        { status: 404 }
      );
    }

    const now = new Date().toISOString();
    dispute.counterpartyResponse = parsed.data.response.trim();
    dispute.respondedByName = actor.fullName;
    dispute.respondedAt = now;
    dispute.status = parsed.data.status;

    if (parsed.data.status === "resolved") {
      const hasOpen = db.disputes.some(
        (d) => d.agreementId === id && d.status !== "resolved"
      );
      if (!hasOpen) {
        agreement.status =
          agreement.repayments.every((r) => r.status === "paid")
            ? "settled"
            : "active";
      }
    }

    const otherPartyId =
      activeId === agreement.borrowerId
        ? agreement.lenderOrSponsorId
        : agreement.borrowerId;

    pushNotification(db, {
      userId: otherPartyId,
      type: "dispute_update",
      title: `Dispute Updated (${dispute.status.replace("_", " ")})`,
      body: `${actor.fullName} responded on "${agreement.title}".`,
      linkHref: `/private-lending?agreementId=${agreement.id}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "dispute",
      entityId: agreement.id,
      action: `dispute_${dispute.status}`,
      summary: `${actor.fullName} responded and updated dispute status to ${dispute.status}.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ dispute, agreement });
  } catch {
    return NextResponse.json(
      { error: "Unable to update dispute." },
      { status: 500 }
    );
  }
}
