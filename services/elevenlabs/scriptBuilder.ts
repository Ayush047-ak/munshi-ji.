import type { PrivateAgreement, SupportedLanguage } from "@/types/munshi";

export type ClauseKey =
  | "full"
  | "principal_interest"
  | "schedule"
  | "obligations_late";

export interface BuiltVoiceScript {
  language: SupportedLanguage;
  clauseKey: ClauseKey;
  scriptText: string;
  flaggedAmbiguities: string[];
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

/**
 * Deterministically builds an agreement explanation script strictly from
 * structured database fields. Never invents or alters contractual terms.
 */
export function buildAgreementScript(
  agreement: PrivateAgreement,
  language: SupportedLanguage,
  clauseKey: ClauseKey
): BuiltVoiceScript {
  const v = agreement.currentVersion;
  const flaggedAmbiguities: string[] = [];

  const firstDue = agreement.repayments[0]?.dueDate ?? "Not specified";
  const lastDue =
    agreement.repayments[agreement.repayments.length - 1]?.dueDate ??
    "Not specified";
  const allDueDates = agreement.repayments.map((r) => r.dueDate).join(", ");

  if (!v.lateFeeTerms || !v.lateFeeTerms.trim()) {
    flaggedAmbiguities.push("Late-payment terms were not specified.");
  }
  if (!v.otherMaterialTerms || !v.otherMaterialTerms.trim()) {
    flaggedAmbiguities.push("No additional material conditions specified.");
  }

  const principalStr = formatInr(v.principalInr);
  const totalStr = formatInr(v.totalRepayableInr);
  const instStr = formatInr(v.installmentAmountInr);
  const count = agreement.repayments.length;

  const lateText =
    v.lateFeeTerms.trim() || "No late-payment fee is specified in this record.";
  const otherText =
    v.otherMaterialTerms.trim() ||
    "No additional material terms are specified beyond the written schedule.";

  // Use first names only for privacy minimisation
  const borrowerFirst = agreement.borrowerName.split(" ")[0] || "Borrower";
  const lenderFirst =
    agreement.lenderOrSponsorName.split(" ")[0] || "Lender or Sponsor";

  if (language === "hi") {
    const pClause = `मूलधन और ब्याज विवरण: इस समझौते "${agreement.title}" की मूल राशि ${principalStr} है। वार्षिक ब्याज दर ${v.interestRatePct} प्रतिशत है, जो ${v.interestType === "simple" ? "साधारण ब्याज (Simple Interest)" : "चक्रवृद्धि ब्याज (Compound Interest)"} के आधार पर तय है। कुल देय राशि ${totalStr} है।`;
    const sClause = `किश्त और भुगतान समय-सारणी: कुल अवधि ${v.durationMonths} महीने है और भुगतान आवृत्ति ${v.repaymentFrequency === "monthly" ? "मासिक" : v.repaymentFrequency === "biweekly" ? "पाक्षिक" : "एकमुश्त"} है। कुल ${count} किश्तें हैं, प्रत्येक किश्त लगभग ${instStr} की है। पहली देय तिथि ${firstDue} और अंतिम देय तिथि ${lastDue} है। सभी देय तिथियाँ: ${allDueDates}।`;
    const oClause = `देरी से भुगतान और जिम्मेदारियाँ: देरी की शर्तें — ${lateText}। उधारकर्ता (${borrowerFirst}) की जिम्मेदारी: ${v.borrowerObligations}। ऋणदाता या प्रायोजक (${lenderFirst}) की जिम्मेदारी: ${v.lenderOrSponsorObligations}। अन्य मुख्य शर्तें: ${otherText}।`;

    const map: Record<ClauseKey, string> = {
      full: `नमस्ते, यह मुंशी जी द्वारा तैयार समझौता स्पष्टीकरण है। ${pClause} ${sClause} ${oClause} कृपया स्वीकार करने से पहले मूल लिखित समझौता ध्यान से पढ़ें।`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };

    return {
      language,
      clauseKey,
      scriptText: map[clauseKey],
      flaggedAmbiguities,
    };
  }

  if (language === "mr") {
    const pClause = `मुद्दल आणि व्याज तपशील: "${agreement.title}" या कराराची मूळ रक्कम ${principalStr} आहे. वार्षिक व्याजदर ${v.interestRatePct} टक्के असून गणना ${v.interestType === "simple" ? "सरळ व्याज (Simple Interest)" : "चक्रवाढ व्याज (Compound Interest)"} पद्धतीने आहे. एकूण परतफेड रक्कम ${totalStr} आहे.`;
    const sClause = `हप्ते आणि देय तारखा: कराराचा कालावधी ${v.durationMonths} महिने आहे आणि परतफेड वारंवारता ${v.repaymentFrequency === "monthly" ? "मासिक" : v.repaymentFrequency === "biweekly" ? "पंधरवड्याची" : "एकत्रित"} आहे. एकूण ${count} हप्ते असून प्रत्येक हप्ता अंदाजे ${instStr} आहे. पहिली देय तारीख ${firstDue} आणि शेवटची देय तारीख ${lastDue} आहे. सर्व देय तारखा: ${allDueDates}.`;
    const oClause = `उशिरा देयक अटी आणि जबाबदाऱ्या: उशिरा देयक अटी — ${lateText}. कर्जदार (${borrowerFirst}) यांची जबाबदारी: ${v.borrowerObligations}. कर्जदाता किंवा प्रायोजक (${lenderFirst}) यांची जबाबदारी: ${v.lenderOrSponsorObligations}. इतर महत्त्वाच्या अटी: ${otherText}.`;

    const map: Record<ClauseKey, string> = {
      full: `नमस्कार, हे मुंशी जी चे करार स्पष्टीकरण आहे. ${pClause} ${sClause} ${oClause} स्वीकारण्यापूर्वी कृपया मूळ लिखित करार काळजीपूर्वक वाचा.`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };

    return {
      language,
      clauseKey,
      scriptText: map[clauseKey],
      flaggedAmbiguities,
    };
  }

  // English default
  const pClause = `Principal and Interest Summary: For the agreement "${agreement.title}", the principal amount is ${principalStr}. The annual interest rate is ${v.interestRatePct} percent, calculated as ${v.interestType} interest. The total repayable amount is ${totalStr}.`;
  const sClause = `Instalment Schedule and Due Dates: The duration is ${v.durationMonths} months with a ${v.repaymentFrequency.replace("_", " ")} repayment frequency, across ${count} instalment(s) of approximately ${instStr} each. The first due date is ${firstDue} and the final due date is ${lastDue}. Scheduled due dates are: ${allDueDates}.`;
  const oClause = `Late-Payment Terms and Responsibilities: Late-payment terms — ${lateText} Responsibilities of ${borrowerFirst}: ${v.borrowerObligations} Responsibilities of ${lenderFirst}: ${v.lenderOrSponsorObligations} Other material conditions: ${otherText}`;

  const map: Record<ClauseKey, string> = {
    full: `Hello, here is your Munshi Ji agreement explanation. ${pClause} ${sClause} ${oClause} Please read the written agreement carefully before accepting.`,
    principal_interest: pClause,
    schedule: sClause,
    obligations_late: oClause,
  };

  return {
    language,
    clauseKey,
    scriptText: map[clauseKey],
    flaggedAmbiguities,
  };
}
