import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";
import {
  analyzeCreditProfile,
  parseUploadedCreditText,
} from "@/services/credit/reportAnalyzer";

const CibilActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("analyze_demo"),
    consentGranted: z.literal(true, {
      errorMap: () => ({
        message: "Explicit user consent is required before analysing a report.",
      }),
    }),
  }),
  z.object({
    action: z.literal("analyze_upload"),
    consentGranted: z.literal(true, {
      errorMap: () => ({
        message: "Explicit user consent is required before processing an uploaded report.",
      }),
    }),
    fileName: z.string().min(1).max(120),
    rawContent: z.string().min(5).max(50000),
  }),
  z.object({
    action: z.literal("toggle_reminder"),
    enabled: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CibilActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Invalid request or missing explicit consent.",
        },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const personaId = getValidPersonaId(
      db,
      req.cookies.get("munshi_persona")?.value
    );
    const persona = db.personas.find((p) => p.id === personaId);
    const now = new Date().toISOString();

    if (parsed.data.action === "toggle_reminder") {
      const current = db.cibilAnalysis[personaId];
      current.paymentReminderEnabled = parsed.data.enabled;
      writeDatabase(db);
      return NextResponse.json({ cibilAnalysis: current });
    }

    if (parsed.data.action === "analyze_demo") {
      const profile = db.creditProfiles[personaId];
      const result = analyzeCreditProfile(profile);

      db.cibilAnalysis[personaId] = {
        ...db.cibilAnalysis[personaId],
        consentGranted: true,
        consentGrantedAt: now,
        lastAnalyzedSource: "sample_demo",
        lastFileName: "MunshiJi_Sample_Bureau_Report.json",
        findings: result.findings,
        discrepancies: result.discrepancies,
      };

      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: persona?.fullName ?? personaId,
        entityType: "credit_report",
        entityId: profile.id,
        action: "consent_and_demo_analysis",
        summary:
          "Explicit consent recorded and Sample/Demo credit report analysed.",
        createdAt: now,
      });

      writeDatabase(db);
      return NextResponse.json({
        creditProfile: profile,
        cibilAnalysis: db.cibilAnalysis[personaId],
      });
    }

    // Upload mode
    const parsedUpload = parseUploadedCreditText(
      parsed.data.rawContent,
      parsed.data.fileName
    );
    const existingProfile = db.creditProfiles[personaId];
    const updatedProfile = {
      ...existingProfile,
      sourceType: "user_entered" as const,
      officialScore: parsedUpload.officialScore,
      utilisationPct: parsedUpload.utilisationPct,
      outstandingDuesInr: parsedUpload.outstandingDuesInr,
      onTimePaymentStatus:
        parsedUpload.missedPayments > 0
          ? `${parsedUpload.missedPayments} missed payment(s) noted in uploaded file`
          : existingProfile.officialScore === null &&
              parsedUpload.officialScore === null
            ? "Uploaded summary without bureau score"
            : "No missed payments reported in uploaded summary",
      accounts:
        parsedUpload.missedPayments > 0 || parsedUpload.outstandingDuesInr > 0
          ? [
              {
                accountLabel: `Uploaded Summary (${parsed.data.fileName})`,
                type: "Credit Account Summary",
                balanceInr: parsedUpload.outstandingDuesInr,
                limitInr:
                  parsedUpload.utilisationPct && parsedUpload.utilisationPct > 0
                    ? Math.round(
                        (parsedUpload.outstandingDuesInr * 100) /
                          parsedUpload.utilisationPct
                      )
                    : Math.max(parsedUpload.outstandingDuesInr, 25000),
                status: "Active",
                missedPayments: parsedUpload.missedPayments,
              },
            ]
          : existingProfile.accounts,
      discrepancies: parsedUpload.discrepancies,
      updatedAt: now,
    };

    db.creditProfiles[personaId] = updatedProfile;
    const analysis = analyzeCreditProfile(updatedProfile);

    db.cibilAnalysis[personaId] = {
      ...db.cibilAnalysis[personaId],
      consentGranted: true,
      consentGrantedAt: now,
      lastAnalyzedSource: "user_entered",
      lastFileName: parsed.data.fileName,
      findings: analysis.findings,
      discrepancies: analysis.discrepancies,
    };

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: persona?.fullName ?? personaId,
      entityType: "credit_report_upload",
      entityId: parsed.data.fileName,
      action: "consent_and_upload_analysis",
      summary: `Explicit consent recorded and user file "${parsed.data.fileName}" analysed.`,
      createdAt: now,
    });

    writeDatabase(db);
    return NextResponse.json({
      creditProfile: updatedProfile,
      cibilAnalysis: db.cibilAnalysis[personaId],
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process credit report analysis." },
      { status: 500 }
    );
  }
}
