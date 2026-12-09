import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  BORROWER_COMMITMENT_CLAUSE,
  LENDER_NO_HARASSMENT_CLAUSE,
} from "@/lib/store/demoSeed";
import {
  getValidPersonaId,
  pushNotification,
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
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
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
      pushNotification(db, {
        userId: sponsor.id,
        type: "purchase_request",
        title: "New Purchase Sponsorship Request",
        body: `${activePersona.fullName} requested sponsorship for ${newReq.itemName} (₹${newReq.amountInr.toLocaleString("en-IN")}).`,
        linkHref: "/purchase-assistance",
      });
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
          error: `Only the designated sponsor (${target.sponsorName}) can perform this action.`,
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
      pushNotification(db, {
        userId: target.requesterId,
        type: "purchase_request",
        title: "Purchase Request Declined",
        body: `${activePersona.fullName} declined the purchase request for ${target.itemName}.`,
        linkHref: "/purchase-assistance",
      });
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

      // Prepare the Purchase Sponsorship Agreement for independent review & dual acceptance
      const schedule = calculateRepaymentSchedule({
        principalInr: target.amountInr,
        interestRatePct: 0,
        interestType: "simple",
        durationMonths: target.proposedTenureMonths,
        repaymentFrequency: "monthly",
      });

      const sponsorUser = db.personas.find((p) => p.id === target.sponsorId);
      const requesterUser = db.personas.find(
        (p) => p.id === target.requesterId
      );

      const agreementId = `agr-pr-${Date.now()}`;
      const versionId = `ver-${Date.now()}`;

      const versionObj = {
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
        lawfulChargesNote: "No additional sponsor charges specified.",
        paymentArrangement:
          "Sponsor independently purchases item with their own authorised payment method; borrower reimburses sponsor directly via UPI/bank transfer.",
        lateFeeTerms:
          "No late-payment fee specified. Borrower must notify sponsor at least 3 days ahead if delayed.",
        defaultProvisions:
          "Parties resolve payment timing through the Munshi Ji grievance log first before pursuing lawful remedies.",
        borrowerObligations: `${BORROWER_COMMITMENT_CLAUSE} Planned reimbursement: ₹${schedule.installmentAmountInr.toLocaleString("en-IN")} monthly for ${target.proposedTenureMonths} months.`,
        lenderOrSponsorObligations: `${LENDER_NO_HARASSMENT_CLAUSE} ${target.sponsorName} independently completes the purchase using their own authorised payment method and remains responsible to their card issuer.`,
        otherMaterialTerms:
          "Private purchase sponsorship reimbursement arrangement. Does not transfer cardholder liability and does not automatically impact official CIBIL scores.",
        calculationAssumptions: `0% interest reimbursement of ₹${target.amountInr.toLocaleString("en-IN")} split over ${target.proposedTenureMonths} monthly instalments (~₹${schedule.installmentAmountInr.toLocaleString("en-IN")}/mo).`,
        lenderOrSponsorAcceptedAt: null,
        borrowerAcceptedAt: null,
        createdAt: now,
      };

      const newAgreement = {
        id: agreementId,
        title: `Purchase Sponsorship: ${target.itemName}`,
        agreementType: "purchase_reimbursement" as const,
        lenderOrSponsorId: target.sponsorId,
        lenderOrSponsorName: target.sponsorName,
        lenderOrSponsorContact: sponsorUser?.email ?? "",
        borrowerId: target.requesterId,
        borrowerName: target.requesterName,
        borrowerContact: requesterUser?.email ?? "",
        purchaseRequestId: target.id,
        outsideAgreedConfirmed: true,
        status: "pending_acceptance" as const,
        provenance: "user_entered" as const,
        createdAt: now,
        currentVersion: versionObj,
        versionHistory: [versionObj],
        repayments: schedule.installments.map((inst, idx) => ({
          ...inst,
          id: `rep-${Date.now()}-${idx + 1}`,
          agreementId,
          verificationStatus: "upcoming" as const,
          acknowledgedBy: null,
          acknowledgedAt: null,
        })),
      };

      target.status = "accepted";
      target.agreementId = agreementId;
      db.privateAgreements.unshift(newAgreement);

      pushNotification(db, {
        userId: target.requesterId,
        type: "agreement_invite",
        title: "Purchase Sponsorship Accepted — Agreement Ready",
        body: `${activePersona.fullName} approved your request for ${target.itemName}. Review and independently accept the reimbursement agreement.`,
        linkHref: `/private-lending?agreementId=${agreementId}`,
      });

      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: activePersona.fullName,
        entityType: "purchase_request",
        entityId: target.id,
        action: "sponsor_accepted_agreement_prepared",
        summary: `Sponsor ${activePersona.fullName} accepted request and generated reimbursement agreement ${agreementId} for dual review.`,
        createdAt: now,
      });
      writeDatabase(db);
      return NextResponse.json({
        purchaseRequest: target,
        agreement: newAgreement,
      });
    }

    // confirm_simulated_purchase: Sponsor records that they completed the independent purchase
    if (target.status !== "accepted") {
      return NextResponse.json(
        {
          error:
            "Sponsor must accept the request before recording the purchase completion.",
        },
        { status: 400 }
      );
    }

    const linkedAgreement = db.privateAgreements.find(
      (a) => a.id === target.agreementId
    );
    if (linkedAgreement && linkedAgreement.status === "pending_acceptance") {
      return NextResponse.json(
        {
          error:
            "Both parties must independently accept the reimbursement agreement before recording the purchase.",
        },
        { status: 400 }
      );
    }

    target.status = "simulated_purchased";
    target.simulatedPurchaseConfirmed = true;
    target.simulatedConfirmedAt = now;

    pushNotification(db, {
      userId: target.requesterId,
      type: "purchase_request",
      title: "Sponsor Recorded Purchase",
      body: `${activePersona.fullName} recorded the purchase for ${target.itemName}. Repayment tracking is now active.`,
      linkHref: `/private-lending?agreementId=${target.agreementId}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: activePersona.fullName,
      entityType: "purchase_request",
      entityId: target.id,
      action: "purchase_recorded",
      summary: `Sponsor ${activePersona.fullName} recorded independent purchase completion for ${target.itemName}.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({
      purchaseRequest: target,
      agreement: linkedAgreement ?? null,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process purchase request." },
      { status: 500 }
    );
  }
}
