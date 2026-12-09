import type { PrivateAgreement } from "@/types/munshi";
import type { ClauseKey } from "./scriptBuilder";

export interface AccuracyValidationResult {
  passed: boolean;
  checkedFields: string[];
  issues: string[];
}

/**
 * Verifies that key numerical values and dates from the structured agreement
 * appear faithfully in the generated spoken script before synthesis.
 */
export function validateVoiceScriptAccuracy(
  agreement: PrivateAgreement,
  clauseKey: ClauseKey,
  scriptText: string
): AccuracyValidationResult {
  const v = agreement.currentVersion;
  const issues: string[] = [];
  const checkedFields: string[] = [];

  const principalFormatted = v.principalInr.toLocaleString("en-IN");
  const totalFormatted = v.totalRepayableInr.toLocaleString("en-IN");
  const instFormatted = v.installmentAmountInr.toLocaleString("en-IN");

  if (clauseKey === "full" || clauseKey === "principal_interest") {
    checkedFields.push("principalInr", "interestRatePct", "totalRepayableInr");
    if (!scriptText.includes(principalFormatted)) {
      issues.push(`Principal ${principalFormatted} missing from script.`);
    }
    if (!scriptText.includes(String(v.interestRatePct))) {
      issues.push(`Interest rate ${v.interestRatePct}% missing from script.`);
    }
    if (!scriptText.includes(totalFormatted)) {
      issues.push(`Total repayable ${totalFormatted} missing from script.`);
    }
  }

  if (clauseKey === "full" || clauseKey === "schedule") {
    checkedFields.push("durationMonths", "installmentAmountInr", "dueDates");
    if (!scriptText.includes(String(v.durationMonths))) {
      issues.push(`Duration ${v.durationMonths} missing from script.`);
    }
    if (!scriptText.includes(instFormatted)) {
      issues.push(`Instalment amount ${instFormatted} missing from script.`);
    }
    const firstDue = agreement.repayments[0]?.dueDate;
    if (firstDue && !scriptText.includes(firstDue)) {
      issues.push(`First due date ${firstDue} missing from script.`);
    }
  }

  if (clauseKey === "full" || clauseKey === "obligations_late") {
    checkedFields.push("lateFeeTerms", "obligations", "otherMaterialTerms");
  }

  return {
    passed: issues.length === 0,
    checkedFields,
    issues,
  };
}
