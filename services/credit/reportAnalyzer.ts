import type { CreditProfile, CreditReportFinding } from "@/types/munshi";

export interface AnalyzedReportResult {
  findings: CreditReportFinding[];
  discrepancies: string[];
  parsedScore: number | null;
  parsedUtilisationPct: number | null;
}

/**
 * Analyses a structured CreditProfile (demo or parsed upload) into plain-English
 * findings and recommended actions without fabricating official scores or guaranteeing increases.
 */
export function analyzeCreditProfile(
  profile: CreditProfile
): AnalyzedReportResult {
  const findings: CreditReportFinding[] = [];

  if (profile.officialScore === null && profile.accounts.length === 0) {
    findings.push({
      id: "no-file",
      severity: "low",
      title: "No Active Bureau History Detected",
      plainExplanation:
        "This profile does not show formal credit accounts yet. That is normal for students and first-time users, and Munshi Ji does not invent an official CIBIL score.",
      recommendedAction:
        "Use the CreditStart module to learn credit fundamentals and only consider an eligible secured product when genuinely needed.",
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
      severity: "high",
      title: `${totalMissed} Missed Payment(s) Reported`,
      plainExplanation:
        "Payment history carries the largest weight in credit scoring. Even a single missed or late EMI/card payment can pull down your score for several billing cycles.",
      recommendedAction:
        "Enable automated payment reminders at least 3 days before every due date and ensure minimum or full dues are cleared on time going forward.",
      isDisputeCandidate: false,
    });
  }

  if (profile.utilisationPct !== null && profile.utilisationPct > 30) {
    findings.push({
      id: "high-utilisation",
      severity: profile.utilisationPct > 50 ? "high" : "medium",
      title: `High Credit Utilisation (${profile.utilisationPct}%)`,
      plainExplanation: `You are currently using ${profile.utilisationPct}% of your available credit limit. Lenders generally view utilisation above 30% as a sign of credit stress.`,
      recommendedAction:
        "Pay down active card balances below 30% of your limit (for example, under ₹7,500 on a ₹25,000 limit) before the statement generation date.",
      isDisputeCandidate: false,
    });
  }

  if (profile.discrepancies.length > 0) {
    findings.push({
      id: "report-discrepancy",
      severity: "medium",
      title: `${profile.discrepancies.length} Possible Report Inaccuracy Found`,
      plainExplanation:
        "Your report contains account status details that may not reflect actual closure or balance status.",
      recommendedAction:
        "Cross-check your No-Objection Certificate (NOC) or closure email and raise a formal correction ticket on the official CIBIL / bureau dispute portal.",
      isDisputeCandidate: true,
    });
  }

  if (findings.length === 0) {
    findings.push({
      id: "healthy-profile",
      severity: "low",
      title: "Healthy Credit Habits Observed",
      plainExplanation:
        "Your utilisation is well under 30% and no missed payments or inaccuracies were flagged in this report.",
      recommendedAction:
        "Continue paying full statement balances on time and avoid applying for multiple new credit lines close together.",
      isDisputeCandidate: false,
    });
  }

  return {
    findings,
    discrepancies: profile.discrepancies,
    parsedScore: profile.officialScore,
    parsedUtilisationPct: profile.utilisationPct,
  };
}

/**
 * Parses user-uploaded JSON or plain text credit summary safely on the server.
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

  // Attempt JSON first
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

  // Regex extraction from plain text / CSV summary
  const scoreMatch = trimmed.match(/(?:score|cibil)\s*[:=-]?\s*(\d{3})/i);
  const parsedScoreVal = scoreMatch ? Number(scoreMatch[1]) : null;
  const officialScore =
    parsedScoreVal && parsedScoreVal >= 300 && parsedScoreVal <= 900
      ? parsedScoreVal
      : null;

  const utilMatch = trimmed.match(/(?:utilisation|utilization)\s*[:=-]?\s*(\d{1,3})\s*%?/i);
  const utilVal = utilMatch ? Number(utilMatch[1]) : null;
  const utilisationPct =
    utilVal !== null && utilVal >= 0 && utilVal <= 100 ? utilVal : null;

  const missedMatch = trimmed.match(/(?:missed|late)\s*(?:payments?)?\s*[:=-]?\s*(\d+)/i);
  const missedPayments = missedMatch ? Number(missedMatch[1]) : 0;

  const duesMatch = trimmed.match(/(?:dues|outstanding|balance)\s*[:=-]?\s*(?:rs\.?|inr|₹)?\s*(\d+)/i);
  const outstandingDuesInr = duesMatch ? Number(duesMatch[1]) : 0;

  const discrepancies: string[] = [];
  if (/discrepancy|error|incorrect|wrong|closed.*active/i.test(trimmed)) {
    discrepancies.push(
      `Potential discrepancy keyword detected in uploaded file (${fileName}). Review account closure status carefully.`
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
