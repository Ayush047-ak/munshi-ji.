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

const CreateAgreementSchema = z.object({
  outsideAgreedConfirmed: z.literal(true, {
    errorMap: () => ({
      message:
        "Both parties must have independently agreed to terms outside Munshi Ji before documenting an agreement.",
    }),
  }),
  title: z.string().min(3).max(120),
  counterpartyId: z.string().min(1),
  counterpartyContact: z.string().min(3).max(120),
  creatorRole: z.enum(["lender", "borrower"]),
  principalInr: z.number().positive().max(2000000),
  interestRatePct: z.number().min(0).max(36),
  interestType: z.enum(["simple", "compound"]),
  durationMonths: z.number().int().min(1).max(60),
  repaymentFrequency: z.enum(["monthly", "biweekly", "one_time"]),
  startDateIso: z.string().optional(),
  lawfulChargesNote: z.string().max(240).optional().default(""),
  paymentArrangement: z.string().max(240).optional().default(""),
  lateFeeTerms: z.string().max(300).optional().default(""),
  otherMaterialTerms: z.string().max(500).optional().default(""),
});

const ReviseAgreementSchema = z.object({
  agreementId: z.string().min(1),
  principalInr: z.number().positive().max(2000000),
  interestRatePct: z.number().min(0).max(36),
  interestType: z.enum(["simple", "compound"]),
  durationMonths: z.number().int().min(1).max(60),
  repaymentFrequency: z.enum(["monthly", "biweekly", "one_time"]),
  lateFeeTerms: z.string().max(300).optional().default(""),
  otherMaterialTerms: z.string().max(500).optional().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateAgreementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid private agreement input.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = readDatabase();
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
    const creator = db.personas.find((p) => p.id === activeId)!;
    const counterparty = db.personas.find((p) => p.id === data.counterpartyId);

    if (!counterparty || counterparty.id === creator.id) {
      return NextResponse.json(
        { error: "Please select a valid known counterparty account." },
        { status: 400 }
      );
    }

    const lender = data.creatorRole === "lender" ? creator : counterparty;
    const borrower = data.creatorRole === "borrower" ? creator : counterparty;

    const schedule = calculateRepaymentSchedule({
      principalInr: data.principalInr,
      interestRatePct: data.interestRatePct,
      interestType: data.interestType,
      durationMonths: data.durationMonths,
      repaymentFrequency: data.repaymentFrequency,
      startDateIso: data.startDateIso,
    });

    const now = new Date().toISOString();
    const agreementId = `agr-${Date.now()}`;
    const versionId = `ver-${Date.now()}`;

    const lateTerms =
      data.lateFeeTerms.trim() ||
      "No late-payment fee specified in this record.";
    const lawfulCharges =
      data.lawfulChargesNote.trim() ||
      "No additional lawful charges specified.";
    const paymentArr =
      data.paymentArrangement.trim() ||
      "Direct UPI or bank transfer between known parties.";

    const assumptions =
      data.interestType === "simple"
        ? `Simple annual interest = Principal × Rate% × (Months / 12). Total ₹${schedule.totalRepayableInr.toLocaleString("en-IN")} split across ${schedule.installmentCount} ${data.repaymentFrequency.replace("_", " ")} instalment(s).`
        : `Monthly compound interest = Principal × (1 + Rate%/12)^Months. Total ₹${schedule.totalRepayableInr.toLocaleString("en-IN")} split across ${schedule.installmentCount} ${data.repaymentFrequency.replace("_", " ")} instalment(s).`;

    const versionObj = {
      id: versionId,
      agreementId,
      versionNumber: 1,
      principalInr: Math.round(data.principalInr),
      interestRatePct: data.interestRatePct,
      interestType: data.interestType,
      durationMonths: data.durationMonths,
      repaymentFrequency: data.repaymentFrequency,
      installmentAmountInr: schedule.installmentAmountInr,
      totalRepayableInr: schedule.totalRepayableInr,
      lawfulChargesNote: lawfulCharges,
      paymentArrangement: paymentArr,
      lateFeeTerms: lateTerms,
      defaultProvisions:
        "If payment is delayed or disputed, parties first use the Munshi Ji grievance log before pursuing lawful civil remedies.",
      borrowerObligations: BORROWER_COMMITMENT_CLAUSE,
      lenderOrSponsorObligations: LENDER_NO_HARASSMENT_CLAUSE,
      otherMaterialTerms:
        data.otherMaterialTerms.trim() ||
        "Private record between known parties who arranged terms independently outside Munshi Ji. Not a regulated NBFC-P2P loan.",
      calculationAssumptions: assumptions,
      // Neither party auto-accepts; both independently review & accept v1
      lenderOrSponsorAcceptedAt: null,
      borrowerAcceptedAt: null,
      createdAt: now,
    };

    const newAgreement = {
      id: agreementId,
      title: data.title.trim(),
      agreementType: "private_loan" as const,
      lenderOrSponsorId: lender.id,
      lenderOrSponsorName: lender.fullName,
      lenderOrSponsorContact:
        data.creatorRole === "borrower"
          ? data.counterpartyContact.trim()
          : lender.email,
      borrowerId: borrower.id,
      borrowerName: borrower.fullName,
      borrowerContact:
        data.creatorRole === "lender"
          ? data.counterpartyContact.trim()
          : borrower.email,
      purchaseRequestId: null,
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

    db.privateAgreements.unshift(newAgreement);
    pushNotification(db, {
      userId: counterparty.id,
      type: "agreement_invite",
      title: "New Agreement Awaiting Your Review",
      body: `${creator.fullName} recorded "${newAgreement.title}" (₹${versionObj.principalInr.toLocaleString("en-IN")}) for your independent review and acceptance.`,
      linkHref: `/private-lending?agreementId=${agreementId}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: creator.fullName,
      entityType: "private_agreement",
      entityId: agreementId,
      action: "agreement_created",
      summary: `${creator.fullName} documented "${newAgreement.title}" (v1, ₹${versionObj.principalInr.toLocaleString("en-IN")}) awaiting independent acceptance by both parties.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ agreement: newAgreement }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create private agreement." },
      { status: 500 }
    );
  }
}

/**
 * Creates a new version of an agreement and invalidates prior acceptances
 * so both parties must re-review and re-accept the modified terms.
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ReviseAgreementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid revision parameters.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = readDatabase();
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
    const actor = db.personas.find((p) => p.id === activeId)!;
    const agreement = db.privateAgreements.find(
      (a) => a.id === data.agreementId
    );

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
        { error: "Only parties to this agreement can propose an update." },
        { status: 403 }
      );
    }

    if (agreement.repayments.some((r) => r.status === "paid")) {
      return NextResponse.json(
        {
          error:
            "Terms cannot be edited after repayments have already been recorded. Raise a dispute or create a supplementary record instead.",
        },
        { status: 400 }
      );
    }

    const schedule = calculateRepaymentSchedule({
      principalInr: data.principalInr,
      interestRatePct: data.interestRatePct,
      interestType: data.interestType,
      durationMonths: data.durationMonths,
      repaymentFrequency: data.repaymentFrequency,
    });

    const now = new Date().toISOString();
    const nextVersionNumber = agreement.currentVersion.versionNumber + 1;

    const revisedVersion = {
      ...agreement.currentVersion,
      id: `ver-${Date.now()}`,
      versionNumber: nextVersionNumber,
      principalInr: Math.round(data.principalInr),
      interestRatePct: data.interestRatePct,
      interestType: data.interestType,
      durationMonths: data.durationMonths,
      repaymentFrequency: data.repaymentFrequency,
      installmentAmountInr: schedule.installmentAmountInr,
      totalRepayableInr: schedule.totalRepayableInr,
      lateFeeTerms:
        data.lateFeeTerms.trim() || agreement.currentVersion.lateFeeTerms,
      otherMaterialTerms:
        data.otherMaterialTerms.trim() ||
        agreement.currentVersion.otherMaterialTerms,
      calculationAssumptions:
        data.interestType === "simple"
          ? `Simple annual interest = Principal × Rate% × (Months / 12). Total ₹${schedule.totalRepayableInr.toLocaleString("en-IN")} across ${schedule.installmentCount} instalment(s).`
          : `Monthly compound interest = Principal × (1 + Rate%/12)^Months. Total ₹${schedule.totalRepayableInr.toLocaleString("en-IN")} across ${schedule.installmentCount} instalment(s).`,
      // Invalidate all prior acceptances on edit
      lenderOrSponsorAcceptedAt: null,
      borrowerAcceptedAt: null,
      createdAt: now,
    };

    agreement.currentVersion = revisedVersion;
    agreement.versionHistory.push(revisedVersion);
    agreement.status = "pending_acceptance";
    agreement.repayments = schedule.installments.map((inst, idx) => ({
      ...inst,
      id: `rep-${Date.now()}-${idx + 1}`,
      agreementId: agreement.id,
      verificationStatus: "upcoming" as const,
      acknowledgedBy: null,
      acknowledgedAt: null,
    }));

    const counterpartyId =
      activeId === agreement.borrowerId
        ? agreement.lenderOrSponsorId
        : agreement.borrowerId;

    pushNotification(db, {
      userId: counterpartyId,
      type: "agreement_version_changed",
      title: `Agreement Updated to v${nextVersionNumber}`,
      body: `${actor.fullName} updated "${agreement.title}". Prior acceptances were cleared—please review and accept v${nextVersionNumber}.`,
      linkHref: `/private-lending?agreementId=${agreement.id}`,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "private_agreement",
      entityId: agreement.id,
      action: "version_revised_acceptances_invalidated",
      summary: `${actor.fullName} created v${nextVersionNumber} of "${agreement.title}". Previous acceptances invalidated.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({ agreement });
  } catch {
    return NextResponse.json(
      { error: "Unable to revise agreement version." },
      { status: 500 }
    );
  }
}
