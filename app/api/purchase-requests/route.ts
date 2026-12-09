import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";
import { calculateRepaymentSchedule } from "@/services/finance/repaymentCalculator";

const CreatePurchaseSchema = z.object({
  action: z.literal("create"),
  sponsorId: z.string().min(1),
  itemName: z.string().min(2).max(120),
  merchant: z.string().min(2).max(120),
  amountInr: z.number().positive().max(1000000),
  proposedTenureMonths: z.number().int().min(1).max(36),
  proposedNote: z.string().max(400).optional().default(""),
});

const SponsorDecisionSchema = z.object({
  action: z.enum(["accept", "reject", "confirm_simulated_purchase"]),
  requestId: z.string().min(1),
});

const RequestBodySchema = z.union([
  CreatePurchaseSchema,
  SponsorDecisionSchema,
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RequestBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid purchase request payload.",
        },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const activeId = getValidPersonaId(
      db,
      req.cookies.get("munshi_persona")?.value
    );
    const activePersona = db.personas.find((p) => p.id === activeId)!;
    const now = new Date().toISOString();

    const data = parsed.data;

    if (data.action === "create") {
      const sponsor = db.personas.find((p) => p.id === data.sponsorId);
      if (!sponsor || sponsor.id === activeId) {
        return NextResponse.json(
          { error: "Select a valid known sponsor different from yourself." },
          { status: 400 }
        );
      }

      const newReq = {
        id: `pr-${Date.now()}`,
        requesterId: activeId,
        requesterName: activePersona.fullName,
        sponsorId: sponsor.id,
        sponsorName: sponsor.fullName,
        itemName: data.itemName.trim(),
        merchant: data.merchant.trim(),
        amountInr: Math.round(data.amountInr),
        proposedTenureMonths: data.proposedTenureMonths,
        proposedNote: data.proposedNote.trim(),
        status: "pending" as const,
        simulatedPurchaseConfirmed: false,
        simulatedConfirmedAt: null,
        agreementId: null,
        provenance: "user_entered" as const,
        createdAt: now,
      };

      db.purchaseRequests.unshift(newReq);
      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: activePersona.fullName,
        entityType: "purchase_request",
        entityId: newReq.id,
        action: "created",
        summary: `Created purchase assistance request for ${newReq.itemName} (₹${newReq.amountInr.toLocaleString("en-IN")}).`,
        createdAt: now,
      });

      writeDatabase(db);
      return NextResponse.json({ purchaseRequest: newReq }, { status: 201 });
    }

    const target = db.purchaseRequests.find((pr) => pr.id === data.requestId);
    if (!target) {
      return NextResponse.json(
        { error: "Purchase request not found." },
        { status: 404 }
      );
    }

    if (target.sponsorId !== activeId) {
      return NextResponse.json(
        {
          error: `Only the designated sponsor (${target.sponsorName}) can perform this action. Switch persona to ${target.sponsorName} to review.`,
        },
        { status: 403 }
      );
    }

    if (data.action === "reject") {
      if (target.status !== "pending") {
        return NextResponse.json(
          { error: "Only pending requests can be rejected." },
          { status: 400 }
        );
      }
      target.status = "rejected";
      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: activePersona.fullName,
        entityType: "purchase_request",
        entityId: target.id,
        action: "sponsor_rejected",
        summary: `Sponsor ${activePersona.fullName} declined purchase request for ${target.itemName}.`,
        createdAt: now,
      });
      writeDatabase(db);
      return NextResponse.json({ purchaseRequest: target });
    }

    if (data.action === "accept") {
      if (target.status !== "pending") {
        return NextResponse.json(
          { error: "Only pending requests can be accepted." },
          { status: 400 }
        );
      }
      target.status = "accepted";
      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: activePersona.fullName,
        entityType: "purchase_request",
        entityId: target.id,
        action: "sponsor_accepted",
        summary: `Sponsor ${activePersona.fullName} accepted purchase request for ${target.itemName}.`,
        createdAt: now,
      });
      writeDatabase(db);
      return NextResponse.json({ purchaseRequest: target });
    }

    // confirm_simulated_purchase
    if (target.status !== "accepted") {
      return NextResponse.json(
        {
          error:
            "Sponsor must accept the request before confirming the simulated purchase.",
        },
        { status: 400 }
      );
    }

    const schedule = calculateRepaymentSchedule({
      principalInr: target.amountInr,
      interestRatePct: 0,
      interestType: "simple",
      durationMonths: target.proposedTenureMonths,
      repaymentFrequency: "monthly",
    });

    const agreementId = `agr-pr-${Date.now()}`;
    const versionId = `ver-${Date.now()}`;

    const newAgreement = {
      id: agreementId,
      title: `Purchase Reimbursement: ${target.itemName}`,
      agreementType: "purchase_reimbursement" as const,
      lenderOrSponsorId: target.sponsorId,
      lenderOrSponsorName: target.sponsorName,
      borrowerId: target.requesterId,
      borrowerName: target.requesterName,
      purchaseRequestId: target.id,
      status: "pending_acceptance" as const,
      provenance: "simulated" as const,
      createdAt: now,
      currentVersion: {
        id: versionId,
        agreementId,
        versionNumber: 1,
        principalInr: target.amountInr,
        interestRatePct: 0,
        interestType: "simple" as const,
        durationMonths: target.proposedTenureMonths,
        repaymentFrequency: "monthly" as const,
        installmentAmountInr: schedule.installmentAmountInr,
        totalRepayableInr: schedule.totalRepayableInr,
        lateFeeTerms:
          "No late-payment fee specified. Notify sponsor 3 days ahead if delayed.",
        borrowerObligations: `${target.requesterName} agrees to reimburse ₹${schedule.installmentAmountInr.toLocaleString("en-IN")} monthly for ${target.proposedTenureMonths} months via UPI/bank transfer.`,
        lenderOrSponsorObligations: `${target.sponsorName} independently completed the purchase using their own payment method (simulated in MVP) and remains responsible to their own card issuer.`,
        otherMaterialTerms:
          "Private reimbursement arrangement does not transfer cardholder liability and does not automatically impact official CIBIL scores.",
        lenderOrSponsorAcceptedAt: now,
        borrowerAcceptedAt: null,
        createdAt: now,
      },
      repayments: schedule.installments.map((inst, idx) => ({
        ...inst,
        id: `rep-${Date.now()}-${idx + 1}`,
        agreementId,
      })),
    };

    target.status = "simulated_purchased";
    target.simulatedPurchaseConfirmed = true;
    target.simulatedConfirmedAt = now;
    target.agreementId = agreementId;

    db.privateAgreements.unshift(newAgreement);
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: activePersona.fullName,
      entityType: "purchase_request",
      entityId: target.id,
      action: "simulated_purchase_confirmed",
      summary: `Simulated purchase confirmed by ${activePersona.fullName}; reimbursement agreement ${agreementId} generated pending borrower acceptance.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({
      purchaseRequest: target,
      agreement: newAgreement,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process purchase request." },
      { status: 500 }
    );
  }
}
