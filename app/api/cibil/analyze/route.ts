import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  ensureUserRecords,
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";
import {
  analyzeCreditProfile,
  extractTextFromPdfBuffer,
  parseUploadedCreditText,
} from "@/services/credit/reportAnalyzer";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB limit

const CibilJsonSchema = z.discriminatedUnion("action", [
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
        message:
          "Explicit user consent is required before processing an uploaded report.",
      }),
    }),
    fileName: z.string().min(1).max(120),
    rawContent: z.string().min(5).max(100000),
  }),
  z.object({
    action: z.literal("toggle_reminder"),
    enabled: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const db = readDatabase();
    const personaId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
    ensureUserRecords(db, personaId);
    const persona = db.personas.find((p) => p.id === personaId);
    const now = new Date().toISOString();

    const contentType = req.headers.get("content-type") || "";

    // Support multipart FormData for PDF / file uploads
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const consent = formData.get("consentGranted") === "true";
      if (!consent) {
        return NextResponse.json(
          {
            error:
              "Explicit user consent is required before processing an uploaded credit report.",
          },
          { status: 400 }
        );
      }

      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Please attach a valid .pdf, .json, .csv, or .txt file." },
          { status: 400 }
        );
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "File exceeds the 2 MB upload limit." },
          { status: 400 }
        );
      }

      const ext = file.name.toLowerCase().split(".").pop() || "";
      if (!["pdf", "json", "csv", "txt"].includes(ext)) {
        return NextResponse.json(
          {
            error:
              "Unsupported file format. Upload a .pdf, .json, .csv, or .txt credit summary.",
          },
          { status: 400 }
        );
      }

      let extractedText = "";
      if (ext === "pdf") {
        const arr = await file.arrayBuffer();
        const pdfResult = extractTextFromPdfBuffer(Buffer.from(arr));
        if (pdfResult.isLikelyScannedOrEncrypted) {
          return NextResponse.json(
            {
              error:
                "This PDF appears encrypted or image-scanned and no readable text could be extracted safely. Please upload an unlocked text PDF or paste/upload a .json/.txt/.csv summary.",
            },
            { status: 422 }
          );
        }
        extractedText = pdfResult.text;
      } else {
        extractedText = await file.text();
      }

      return processUploadedText(db, personaId, persona?.fullName ?? personaId, file.name, extractedText, now);
    }

    const body = await req.json();
    const parsed = CibilJsonSchema.safeParse(body);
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

    const data = parsed.data;

    if (data.action === "toggle_reminder") {
      const current = db.cibilAnalysis[personaId];
      current.paymentReminderEnabled = data.enabled;
      writeDatabase(db);
      return NextResponse.json({ cibilAnalysis: current });
    }

    if (data.action === "analyze_demo") {
      const profile = db.creditProfiles[personaId];
      const result = analyzeCreditProfile(profile);

      db.cibilAnalysis[personaId] = {
        ...db.cibilAnalysis[personaId],
        consentGranted: true,
        consentGrantedAt: now,
        lastAnalyzedSource: "sample_demo",
        lastFileName: `${persona?.fullName ?? "User"}_Sample_Credit_Summary.json`,
        findings: result.findings,
        discrepancies: result.discrepancies,
      };

      db.auditLogs.push({
        id: `audit-${Date.now()}`,
        actorName: persona?.fullName ?? personaId,
        entityType: "credit_report",
        entityId: profile.id,
        action: "consent_and_sample_analysis",
        summary: "Explicit consent recorded and credit summary analysed.",
        createdAt: now,
      });

      writeDatabase(db);
      return NextResponse.json({
        creditProfile: profile,
        cibilAnalysis: db.cibilAnalysis[personaId],
      });
    }

    return processUploadedText(
      db,
      personaId,
      persona?.fullName ?? personaId,
      data.fileName,
      data.rawContent,
      now
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process credit report analysis." },
      { status: 500 }
    );
  }
}

function processUploadedText(
  db: ReturnType<typeof readDatabase>,
  personaId: string,
  actorName: string,
  fileName: string,
  rawContent: string,
  now: string
) {
  const parsedUpload = parseUploadedCreditText(rawContent, fileName);
  const existingProfile = db.creditProfiles[personaId];

  const updatedProfile = {
    ...existingProfile,
    sourceType: "user_entered" as const,
    officialScore: parsedUpload.officialScore,
    utilisationPct: parsedUpload.utilisationPct,
    activeAccountsCount:
      parsedUpload.officialScore !== null ||
      parsedUpload.missedPayments > 0 ||
      parsedUpload.outstandingDuesInr > 0
        ? Math.max(1, existingProfile.activeAccountsCount)
        : existingProfile.activeAccountsCount,
    outstandingDuesInr: parsedUpload.outstandingDuesInr,
    onTimePaymentStatus:
      parsedUpload.missedPayments > 0
        ? `${parsedUpload.missedPayments} missed payment(s) extracted from uploaded file`
        : parsedUpload.officialScore === null
          ? "Uploaded summary without bureau score"
          : "No missed payments reported in uploaded summary",
    accounts:
      parsedUpload.missedPayments > 0 ||
      parsedUpload.outstandingDuesInr > 0 ||
      parsedUpload.officialScore !== null
        ? [
            {
              accountLabel: `Uploaded Report Summary (${fileName})`,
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
        : [],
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
    lastFileName: fileName,
    findings: analysis.findings,
    discrepancies: analysis.discrepancies,
  };

  db.auditLogs.push({
    id: `audit-${Date.now()}`,
    actorName,
    entityType: "credit_report_upload",
    entityId: fileName,
    action: "consent_and_upload_analysis",
    summary: `Explicit consent recorded and uploaded file "${fileName}" analysed.`,
    createdAt: now,
  });

  writeDatabase(db);
  return NextResponse.json({
    creditProfile: updatedProfile,
    cibilAnalysis: db.cibilAnalysis[personaId],
  });
}

/**
 * Allows the user to delete their uploaded report data and revoke analysis findings.
 */
export async function DELETE(req: NextRequest) {
  const db = readDatabase();
  const personaId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
  ensureUserRecords(db, personaId);
  const persona = db.personas.find((p) => p.id === personaId);
  const now = new Date().toISOString();

  db.creditProfiles[personaId] = {
    id: `cp-${personaId}`,
    userId: personaId,
    sourceType: "user_entered",
    officialScore: null,
    utilisationPct: null,
    activeAccountsCount: 0,
    onTimePaymentStatus: "Report data deleted by user",
    outstandingDuesInr: 0,
    accounts: [],
    discrepancies: [],
    updatedAt: now,
  };

  db.cibilAnalysis[personaId] = {
    consentGranted: false,
    consentGrantedAt: null,
    lastAnalyzedSource: null,
    lastFileName: null,
    findings: [],
    discrepancies: [],
    paymentReminderEnabled: false,
  };

  db.auditLogs.push({
    id: `audit-${Date.now()}`,
    actorName: persona?.fullName ?? personaId,
    entityType: "credit_report_upload",
    entityId: personaId,
    action: "user_deleted_report_data",
    summary: "User deleted stored credit report summary and revoked consent.",
    createdAt: now,
  });

  writeDatabase(db);
  return NextResponse.json({
    deleted: true,
    creditProfile: db.creditProfiles[personaId],
    cibilAnalysis: db.cibilAnalysis[personaId],
  });
}
