import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";
import { calculateRepaymentSchedule } from "@/services/finance/repaymentCalculator";

const CreateAgreementSchema = z.object({
  title: z.string().min(3).max(120),
  counterpartyId: z.string().min(1),
  creatorRole: z.enum(["lender", "borrower"]),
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

    const db = readDatabase();
    const activeId = getValidPersonaId(
      db,
      req.cookies.get("munshi_persona")?.value
    );
    const creator = db.personas.find((p) => p.id === activeId)!;
    const counterparty = db.personas.find(
      (p) => p.id === parsed.data.counterpartyId
    );

    if (!counterparty || counterparty.id === creator.id) {
      return NextResponse.json(
        { error: "Please select a valid known counterparty." },
        { status: 400 }
      );
    }

    const lender =
      parsed.data.creatorRole === "lender" ? creator : counterparty;
    const borrower =
      parsed.data.creatorRole === "borrower" ? creator : counterparty;

    const schedule = calculateRepaymentSchedule({
      principalInr: parsed.data.principalInr,
      interestRatePct: parsed.data.interestRatePct,
      interestType: parsed.data.interestType,
      durationMonths: parsed.data.durationMonths,
      repaymentFrequency: parsed.data.repaymentFrequency,
    });

    const now = new Date().toISOString();
    const agreementId = `agr-${Date.now()}`;
    const versionId = `ver-${Date.now()}`;

    const lateTerms =
      parsed.data.lateFeeTerms.trim() ||
      "No late-payment fee specified in this agreement.";

    const newAgreement = {
      id: agreementId,
      title: parsed.data.title.trim(),
      agreementType: "private_loan" as const,
      lenderOrSponsorId: lender.id,
      lenderOrSponsorName: lender.fullName,
      borrowerId: borrower.id,
      borrowerName: borrower.fullName,
      purchaseRequestId: null,
      status: "pending_acceptance" as const,
      provenance: "user_entered" as const,
      createdAt: now,
      currentVersion: {
        id: versionId,
        agreementId,
        versionNumber: 1,
        principalInr: Math.round(parsed.data.principalInr),
        interestRatePct: parsed.data.interestRatePct,
        interestType: parsed.data.interestType,
        durationMonths: parsed.data.durationMonths,
        repaymentFrequency: parsed.data.repaymentFrequency,
        installmentAmountInr: schedule.installmentAmountInr,
        totalRepayableInr: schedule.totalRepayableInr,
        lateFeeTerms: lateTerms,
        borrowerObligations: `${borrower.fullName} agrees to repay ₹${schedule.totalRepayableInr.toLocaleString("en-IN")} across ${schedule.installmentCount} ${parsed.data.repaymentFrequency.replace("_", " ")} instalment(s) and record payment references.`,
        lenderOrSponsorObligations: `${lender.fullName} agrees to acknowledge verified repayments promptly and use neutral dispute logging for any discrepancies.`,
        otherMaterialTerms:
          parsed.data.otherMaterialTerms.trim() ||
          "Private record between known parties only. Munshi Ji does not hold or disburse funds and is not a licensed NBFC-P2P lender.",
        lenderOrSponsorAcceptedAt:
          parsed.data.creatorRole === "lender" ? now : null,
        borrowerAcceptedAt: parsed.data.creatorRole === "borrower" ? now : null,
        createdAt: now,
      },
      repayments: schedule.installments.map((inst, idx) => ({
        ...inst,
        id: `rep-${Date.now()}-${idx + 1}`,
        agreementId,
      })),
    };

    db.privateAgreements.unshift(newAgreement);
    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: creator.fullName,
      entityType: "private_agreement",
      entityId: agreementId,
      action: "agreement_created",
      summary: `${creator.fullName} drafted "${newAgreement.title}" (₹${newAgreement.currentVersion.principalInr.toLocaleString("en-IN")}) awaiting dual acceptance.`,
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
