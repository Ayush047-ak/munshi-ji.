import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  getValidPersonaId,
  pushNotification,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const RecordRepaymentSchema = z.object({
  installmentId: z.string().min(1),
  paymentReference: z.string().min(3).max(80),
  receiptNote: z.string().max(240).optional().default(""),
});

const AcknowledgeRepaymentSchema = z.object({
  installmentId: z.string().min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = RecordRepaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please enter a valid payment reference (min 3 characters).",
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
        { error: "Only parties to this agreement can record repayments." },
        { status: 403 }
      );
    }

    if (agreement.status === "pending_acceptance") {
      return NextResponse.json(
        {
          error:
            "Both parties must accept the agreement before recording repayments.",
        },
        { status: 400 }
      );
    }

    const installment = agreement.repayments.find(
      (r) => r.id === parsed.data.installmentId
    );
    if (!installment) {
      return NextResponse.json(
        { error: "Instalment not found." },
        { status: 404 }
      );
    }

    if (installment.status === "paid") {
      return NextResponse.json(
        {
          error:
            "This instalment already has a recorded payment and cannot be overwritten.",
        },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    installment.amountPaidInr = installment.amountDueInr;
    installment.paymentReference = parsed.data.paymentReference.trim();
    installment.receiptNote =
      parsed.data.receiptNote.trim() || "Self-reported in Munshi Ji.";
    installment.status = "paid";
    installment.verificationStatus = "self_reported";
    installment.recordedBy = actor.fullName;
    installment.recordedAt = now;

    const counterpartyId =
      activeId === agreement.borrowerId
        ? agreement.lenderOrSponsorId
        : agreement.borrowerId;

    pushNotification(db, {
      userId: counterpartyId,
      type: "repayment_recorded",
      title: "Self-Reported Repayment Logged",
      body: `${actor.fullName} recorded instalment #${installment.installmentNumber} (₹${installment.amountPaidInr.toLocaleString("en-IN")}, Ref: ${installment.paymentReference}). Please verify and acknowledge.`,
      linkHref: `/private-lending?agreementId=${agreement.id}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "repayment",
      entityId: agreement.id,
      action: "self_reported_repayment_recorded",
      summary: `${actor.fullName} recorded self-reported instalment #${installment.installmentNumber} (₹${installment.amountPaidInr.toLocaleString("en-IN")}, Ref: ${installment.paymentReference}).`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ agreement });
  } catch {
    return NextResponse.json(
      { error: "Unable to record repayment." },
      { status: 500 }
    );
  }
}

/**
 * Allows the counterparty to acknowledge a self-reported payment receipt.
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = AcknowledgeRepaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid instalment ID." },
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
        { error: "Only parties to this agreement can acknowledge payments." },
        { status: 403 }
      );
    }

    const installment = agreement.repayments.find(
      (r) => r.id === parsed.data.installmentId
    );
    if (!installment || installment.status !== "paid") {
      return NextResponse.json(
        { error: "Only a recorded payment can be acknowledged." },
        { status: 400 }
      );
    }

    if (installment.recordedBy === actor.fullName) {
      return NextResponse.json(
        {
          error:
            "You cannot acknowledge your own self-reported payment. Only the counterparty can confirm receipt.",
        },
        { status: 403 }
      );
    }

    const now = new Date().toISOString();
    installment.verificationStatus = "acknowledged";
    installment.acknowledgedBy = actor.fullName;
    installment.acknowledgedAt = now;

    const allAcknowledged = agreement.repayments.every(
      (r) => r.status === "paid" && r.verificationStatus === "acknowledged"
    );
    if (allAcknowledged && agreement.status !== "disputed") {
      agreement.status = "settled";
    }

    const otherPartyId =
      activeId === agreement.borrowerId
        ? agreement.lenderOrSponsorId
        : agreement.borrowerId;

    pushNotification(db, {
      userId: otherPartyId,
      type: "repayment_acknowledged",
      title: "Payment Receipt Acknowledged",
      body: `${actor.fullName} acknowledged instalment #${installment.installmentNumber} for "${agreement.title}".`,
      linkHref: `/private-lending?agreementId=${agreement.id}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "repayment",
      entityId: agreement.id,
      action: "payment_acknowledged_by_counterparty",
      summary: `${actor.fullName} acknowledged receipt of instalment #${installment.installmentNumber} (Ref: ${installment.paymentReference}).`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ agreement });
  } catch {
    return NextResponse.json(
      { error: "Unable to acknowledge repayment." },
      { status: 500 }
    );
  }
}
