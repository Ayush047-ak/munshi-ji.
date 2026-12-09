import zlib from "zlib";
import type { CreditProfile, CreditReportFinding } from "@/types/munshi";

export interface AnalyzedReportResult {
  findings: CreditReportFinding[];
  discrepancies: string[];
  parsedScore: number | null;
  parsedUtilisationPct: number | null;
}

/**
 * Extracts readable ASCII/UTF-8 text strings from uncompressed or FlateDecode
 * PDF streams without native dependencies. Flags scanned/encrypted PDFs cleanly.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): {
  text: string;
  isLikelyScannedOrEncrypted: boolean;
} {
  const rawLatin = buffer.toString("latin1");
  if (/\/Encrypt\b/.test(rawLatin)) {
    return { text: "", isLikelyScannedOrEncrypted: true };
  }

  const collected: string[] = [];

  // 1. Decompress FlateDecode content streams where present
  const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(rawLatin)) !== null) {
    const chunk = Buffer.from(match[1], "latin1");
    try {
      const inflated = zlib.inflateSync(chunk).toString("latin1");
      collected.push(extractPdfTextOperators(inflated));
    } catch {
      collected.push(extractPdfTextOperators(match[1]));
    }
  }

  // Fallback for uncompressed PDF literals
  if (collected.join(" ").trim().length < 20) {
    collected.push(extractPdfTextOperators(rawLatin));
  }

  const joined = collected
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    text: joined,
    isLikelyScannedOrEncrypted: joined.length < 15,
  };
}

function extractPdfTextOperators(pdfStream: string): string {
  const parts: string[] = [];
  const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|")/g;
  let m: RegExpExecArray | null;
  while ((m = literalRegex.exec(pdfStream)) !== null) {
    parts.push(
      m[1]
        .replace(/\\n/g, " ")
        .replace(/\\r/g, " ")
        .replace(/\\([()\\])/g, "$1")
    );
  }
  const tjArrayRegex = /\[([^\]]+)\]\s*TJ/g;
  while ((m = tjArrayRegex.exec(pdfStream)) !== null) {
    const inner = m[1].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
    if (inner) {
      parts.push(
        inner
          .map((s) =>
            s
              .slice(1, -1)
              .replace(/\\([()\\])/g, "$1")
          )
          .join("")
      );
    }
  }
  return parts.join(" ");
}

/**
 * Analyses a CreditProfile into prioritised actions, explicitly separating
 * factual report data (officialFact) from educational observations (aiObservation).
 */
export function analyzeCreditProfile(
  profile: CreditProfile
): AnalyzedReportResult {
  const findings: CreditReportFinding[] = [];

  if (profile.officialScore === null && profile.accounts.length === 0) {
    findings.push({
      id: "no-file",
      priority: 1,
      severity: "low",
      title: "No Active Bureau History Present",
      officialFact:
        "No official credit score or active bureau accounts were found in this profile.",
      aiObservation:
        "Having no credit file is normal for students and first-time earners. Munshi Ji never fabricates a score.",
      recommendedAction:
        "Complete the CreditStart readiness checklist before considering any starter product, and avoid unnecessary loans.",
      isDisputeCandidate: false,
    });

    return {
      findings,
      discrepancies: [],
      parsedScore: null,
      parsedUtilisationPct: null,
    };
  }

  const totalMissed = profile.accounts.reduce(
    (sum, acc) => sum + (acc.missedPayments || 0),
    0
  );

  if (totalMissed > 0) {
    findings.push({
      id: "missed-payments",
      priority: 1,
      severity: "high",
      title: `${totalMissed} Missed Payment(s) in Report`,
      officialFact: `Report indicates ${totalMissed} missed or late payment(s) across ${profile.activeAccountsCount} active account(s).`,
      aiObservation:
        "Repayment regularity is a primary factor in credit scoring; consecutive on-time cycles help stabilise future reporting.",
      recommendedAction:
        "Priority 1: Enable payment reminders 3 days ahead of due dates and clear any overdue balance immediately.",
      isDisputeCandidate: false,
    });
  }

  if (profile.utilisationPct !== null && profile.utilisationPct > 30) {
    findings.push({
      id: "high-utilisation",
      priority: totalMissed > 0 ? 2 : 1,
      severity: profile.utilisationPct > 50 ? "high" : "medium",
      title: `Credit Utilisation at ${profile.utilisationPct}%`,
      officialFact: `Reported balances represent ${profile.utilisationPct}% of available credit limits (Outstanding dues: ₹${profile.outstandingDuesInr.toLocaleString("en-IN")}).`,
      aiObservation:
        "Credit usage above 30% of available limits commonly indicates higher credit dependency.",
      recommendedAction:
        "Priority 2: Reduce card balances below 30% of the limit before the monthly statement generation date.",
      isDisputeCandidate: false,
    });
  }

  if (profile.discrepancies.length > 0) {
    findings.push({
      id: "report-discrepancy",
      priority: 3,
      severity: "medium",
      title: `${profile.discrepancies.length} Possible Report Discrepancy Flagged`,
      officialFact: profile.discrepancies.join(" "),
      aiObservation:
        "Closed accounts still marked active or mismatched balances can only be corrected by the credit bureau after lender verification.",
      recommendedAction:
        "Priority 3: Collect your loan closure NOC and submit an official correction request on the TransUnion CIBIL dispute portal.",
      isDisputeCandidate: true,
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: "healthy-profile",
      priority: 3,
      severity: "low",
      title: "Consistent Credit Profile Reported",
      officialFact: `Reported score ${profile.officialScore ?? "N/A"}, utilisation ${profile.utilisationPct ?? 0}%, and 0 missed payments flagged.`,
      aiObservation:
        "Your reported payment discipline and low utilisation align with responsible credit management.",
      recommendedAction:
        "Maintain full statement payments on time and avoid multiple simultaneous credit applications.",
      isDisputeCandidate: false,
    });
  }

  findings.sort((a, b) => a.priority - b.priority);

  return {
    findings,
    discrepancies: profile.discrepancies,
    parsedScore: profile.officialScore,
    parsedUtilisationPct: profile.utilisationPct,
  };
}

/**
 * Parses user-uploaded JSON, CSV, TXT, or extracted PDF text safely on the server.
 * Never fabricates a score if none is present in the uploaded content.
 */
export function parseUploadedCreditText(
  rawText: string,
  fileName: string
): {
  officialScore: number | null;
  utilisationPct: number | null;
  missedPayments: number;
  discrepancies: string[];
  outstandingDuesInr: number;
} {
  const trimmed = rawText.trim();

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const score =
        typeof parsed.officialScore === "number" &&
        parsed.officialScore >= 300 &&
        parsed.officialScore <= 900
          ? Math.round(parsed.officialScore)
          : null;
      const util =
        typeof parsed.utilisationPct === "number" &&
        parsed.utilisationPct >= 0 &&
        parsed.utilisationPct <= 100
          ? Math.round(parsed.utilisationPct)
          : null;
      const missed =
        typeof parsed.missedPayments === "number" && parsed.missedPayments >= 0
          ? Math.round(parsed.missedPayments)
          : 0;
      const dues =
        typeof parsed.outstandingDuesInr === "number" &&
        parsed.outstandingDuesInr >= 0
          ? parsed.outstandingDuesInr
          : 0;
      const discrepancies = Array.isArray(parsed.discrepancies)
        ? parsed.discrepancies.filter((d): d is string => typeof d === "string")
        : [];

      return {
        officialScore: score,
        utilisationPct: util,
        missedPayments: missed,
        discrepancies,
        outstandingDuesInr: dues,
      };
    } catch {
      // Fall through to text extraction
    }
  }

  const scoreMatch = trimmed.match(/(?:score|cibil)\s*[:=-]?\s*(\d{3})/i);
  const parsedScoreVal = scoreMatch ? Number(scoreMatch[1]) : null;
  const officialScore =
    parsedScoreVal && parsedScoreVal >= 300 && parsedScoreVal <= 900
      ? parsedScoreVal
      : null;

  const utilMatch = trimmed.match(
    /(?:utilisation|utilization)\s*[:=-]?\s*(\d{1,3})\s*%?/i
  );
  const utilVal = utilMatch ? Number(utilMatch[1]) : null;
  const utilisationPct =
    utilVal !== null && utilVal >= 0 && utilVal <= 100 ? utilVal : null;

  const missedMatch = trimmed.match(
    /(?:missed|late)\s*(?:payments?)?\s*[:=-]?\s*(\d+)/i
  );
  const missedPayments = missedMatch ? Number(missedMatch[1]) : 0;

  const duesMatch = trimmed.match(
    /(?:dues|outstanding|balance)\s*[:=-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+)/i
  );
  const outstandingDuesInr = duesMatch
    ? Number(duesMatch[1].replace(/,/g, "")) || 0
    : 0;

  const discrepancies: string[] = [];
  if (/discrepancy|error|incorrect|wrong|closed.*active/i.test(trimmed)) {
    discrepancies.push(
      `Potential discrepancy flagged in uploaded file (${fileName}). Verify account closure status against your NOC.`
    );
  }

  return {
    officialScore,
    utilisationPct,
    missedPayments,
    discrepancies,
    outstandingDuesInr,
  };
}
