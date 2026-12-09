import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const RecordRepaymentSchema = z.object({
  installmentId: z.string().min(1),
  paymentReference: z.string().min(3).max(80),
  receiptNote: z.string().max(240).optional().default(""),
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

    const now = new Date().toISOString();
    installment.amountPaidInr = installment.amountDueInr;
    installment.paymentReference = parsed.data.paymentReference.trim();
    installment.receiptNote =
      parsed.data.receiptNote.trim() || "Recorded in Munshi Ji.";
    installment.status = "paid";
    installment.recordedBy = actor.fullName;
    installment.recordedAt = now;

    const allPaid = agreement.repayments.every((r) => r.status === "paid");
    if (allPaid && agreement.status !== "disputed") {
      agreement.status = "settled";
    }

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "repayment",
      entityId: agreement.id,
      action: "repayment_recorded",
      summary: `${actor.fullName} recorded instalment #${installment.installmentNumber} (₹${installment.amountPaidInr.toLocaleString("en-IN")}, Ref: ${installment.paymentReference}).`,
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
