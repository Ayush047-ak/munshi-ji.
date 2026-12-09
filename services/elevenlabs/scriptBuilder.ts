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
 * Deterministically builds a faithful agreement explanation strictly from
 * structured database fields across English, Hindi, Marathi, Telugu, and Bengali.
 * Never invents, omits, or alters contractual terms.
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

  const borrowerFirst = agreement.borrowerName.split(" ")[0] || "Borrower";
  const lenderFirst =
    agreement.lenderOrSponsorName.split(" ")[0] || "Lender or Sponsor";

  if (language === "hi") {
    const pClause = `मूलधन और ब्याज विवरण: समझौता "${agreement.title}" (संस्करण ${v.versionNumber}) की मूल राशि ${principalStr} है। वार्षिक ब्याज दर ${v.interestRatePct} प्रतिशत है, जो ${v.interestType === "simple" ? "साधारण ब्याज" : "चक्रवृद्धि ब्याज"} पर आधारित है। कुल देय राशि ${totalStr} है।`;
    const sClause = `किश्त और देय तिथियाँ: अवधि ${v.durationMonths} महीने है और भुगतान आवृत्ति ${v.repaymentFrequency === "monthly" ? "मासिक" : v.repaymentFrequency === "biweekly" ? "पाक्षिक" : "एकमुश्त"} है। कुल ${count} किश्तें हैं, प्रत्येक किश्त लगभग ${instStr} की है। पहली देय तिथि ${firstDue} और अंतिम तिथि ${lastDue} है। सभी तिथियाँ: ${allDueDates}।`;
    const oClause = `देरी की शर्तें और जिम्मेदारियाँ: देरी की शर्तें — ${lateText}। ${borrowerFirst} की जिम्मेदारी: ${v.borrowerObligations}। ${lenderFirst} की जिम्मेदारी (बिना किसी धमकी या उत्पीड़न के सम्मानजनक संवाद): ${v.lenderOrSponsorObligations}। अन्य शर्तें: ${otherText}।`;

    const map: Record<ClauseKey, string> = {
      full: `नमस्ते, यह मुंशी जी द्वारा तैयार समझौता स्पष्टीकरण है। ${pClause} ${sClause} ${oClause} कृपया स्वीकार करने से पहले मूल लिखित समझौता ध्यान से पढ़ें। यह ऑडियो कानूनी हस्ताक्षर नहीं है।`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "mr") {
    const pClause = `मुद्दल आणि व्याज तपशील: "${agreement.title}" (आवृत्ती ${v.versionNumber}) या कराराची मूळ रक्कम ${principalStr} आहे. वार्षिक व्याजदर ${v.interestRatePct} टक्के असून गणना ${v.interestType === "simple" ? "सरळ व्याज" : "चक्रवाढ व्याज"} पद्धतीने आहे. एकूण परतफेड रक्कम ${totalStr} आहे.`;
    const sClause = `हप्ते आणि देय तारखा: कालावधी ${v.durationMonths} महिने असून वारंवारता ${v.repaymentFrequency === "monthly" ? "मासिक" : v.repaymentFrequency === "biweekly" ? "पंधरवड्याची" : "एकत्रित"} आहे. एकूण ${count} हप्ते आहेत, प्रत्येक हप्ता अंदाजे ${instStr} आहे. पहिली तारीख ${firstDue} आणि शेवटची तारीख ${lastDue} आहे. सर्व तारखा: ${allDueDates}.`;
    const oClause = `उशिरा देयक अटी आणि जबाबदाऱ्या: उशिरा देयक अटी — ${lateText}. ${borrowerFirst} यांची जबाबदारी: ${v.borrowerObligations}. ${lenderFirst} यांची जबाबदारी (कोणतीही धमकी किंवा छळ न करता सन्मानपूर्वक संवाद): ${v.lenderOrSponsorObligations}. इतर अटी: ${otherText}.`;

    const map: Record<ClauseKey, string> = {
      full: `नमस्कार, हे मुंशी जी चे करार स्पष्टीकरण आहे. ${pClause} ${sClause} ${oClause} स्वीकारण्यापूर्वी कृपया मूळ लिखित करार काळजीपूर्वक वाचा. हा ऑडिओ कायदेशीर सही नाही.`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "te") {
    const pClause = `అసలు మరియు వడ్డీ వివరాలు: "${agreement.title}" (వెర్షన్ ${v.versionNumber}) ఒప్పందంలో అసలు మొత్తం ${principalStr}. వార్షిక వడ్డీ రేటు ${v.interestRatePct} శాతం (${v.interestType === "simple" ? "సాధారణ వడ్డీ" : "చక్రవడ్డీ"}). మొత్తం తిరిగి చెల్లించాల్సిన మొత్తం ${totalStr}.`;
    const sClause = `వాయిదాలు మరియు చెల్లింపు తేదీలు: కాలపరిమితి ${v.durationMonths} నెలలు, చెల్లింపు విధానం ${v.repaymentFrequency === "monthly" ? "నెలవారీ" : v.repaymentFrequency === "biweekly" ? "రెండు వారాలకోసారి" : "ఒకేసారి"}. మొత్తం ${count} వాయిదాలు, ఒక్కో వాయిదా సుమారు ${instStr}. మొదటి తేదీ ${firstDue} మరియు చివరి తేదీ ${lastDue}. అన్ని తేదీలు: ${allDueDates}.`;
    const oClause = `ఆలస్యపు నిబంధనలు మరియు బాధ్యతలు: ఆలస్యపు రుసుము నిబంధనలు — ${lateText}. ${borrowerFirst} బాధ్యతలు: ${v.borrowerObligations}. ${lenderFirst} బాధ్యతలు (బెదిరింపులు లేదా వేధింపులు లేకుండా మర్యాదపూర్వక సంభాషణ): ${v.lenderOrSponsorObligations}. ఇతర ముఖ్య నిబంధనలు: ${otherText}.`;

    const map: Record<ClauseKey, string> = {
      full: `నమస్కారం, ఇది మున్షీ జీ ఒప్పంద వివరణ. ${pClause} ${sClause} ${oClause} అంగీకరించే ముందు దయచేసి అసలు లిఖిత ఒప్పందాన్ని జాగ్రత్తగా చదవండి. ఈ ఆడియో చట్టపరమైన సంతకం కాదు.`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "bn") {
    const pClause = `মূলধন ও সুদের বিবরণ: "${agreement.title}" (সংস্করণ ${v.versionNumber}) চুক্তির মূল পরিমাণ ${principalStr}। বার্ষিক সুদের হার ${v.interestRatePct} শতাংশ, যা ${v.interestType === "simple" ? "সরল সুদ" : "চক্রবৃদ্ধি সুদ"} হিসেবে গণনা করা হয়েছে। মোট পরিশোধযোগ্য পরিমাণ ${totalStr}।`;
    const sClause = `কিস্তি ও পরিশোধের তারিখ: সময়কাল ${v.durationMonths} মাস এবং পরিশোধের ধরন ${v.repaymentFrequency === "monthly" ? "মাসিক" : v.repaymentFrequency === "biweekly" ? "পাক্ষিক" : "এককালীন"}। মোট ${count}টি কিস্তি, প্রতিটি কিস্তি আনুমানিক ${instStr}। প্রথম তারিখ ${firstDue} এবং শেষ তারিখ ${lastDue}। সব তারিখ: ${allDueDates}।`;
    const oClause = `বিলম্বের শর্ত ও দায়িত্বসমূহ: বিলম্বের শর্ত — ${lateText}। ${borrowerFirst}-এর দায়িত্ব: ${v.borrowerObligations}। ${lenderFirst}-এর দায়িত্ব (কোনো হুমকি বা হয়রানি ছাড়া সম্মানজনক যোগাযোগ): ${v.lenderOrSponsorObligations}। অন্যান্য শর্তাবলী: ${otherText}।`;

    const map: Record<ClauseKey, string> = {
      full: `নমস্কার, এটি মুন্সী জি-র চুক্তি ব্যাখ্যা। ${pClause} ${sClause} ${oClause} সম্মতি দেওয়ার আগে অনুগ্রহ করে মূল লিখিত চুক্তিটি মনোযোগ দিয়ে পড়ুন। এই অডিও কোনো আইনি স্বাক্ষর নয়।`,
      principal_interest: pClause,
      schedule: sClause,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  // English default
  const pClause = `Principal and Interest Summary: For "${agreement.title}" (Version ${v.versionNumber}), the principal amount is ${principalStr}. The annual interest rate is ${v.interestRatePct} percent, calculated as ${v.interestType} interest. The total repayable amount is ${totalStr}.`;
  const sClause = `Instalment Schedule and Due Dates: The duration is ${v.durationMonths} months with a ${v.repaymentFrequency.replace("_", " ")} repayment frequency, across ${count} instalment(s) of approximately ${instStr} each. The first due date is ${firstDue} and the final due date is ${lastDue}. Scheduled due dates are: ${allDueDates}.`;
  const oClause = `Late-Payment Terms and Responsibilities: Late-payment terms — ${lateText} Responsibilities of ${borrowerFirst}: ${v.borrowerObligations} Responsibilities of ${lenderFirst} (including the strict no-harassment commitment): ${v.lenderOrSponsorObligations} Other material conditions: ${otherText}`;

  const map: Record<ClauseKey, string> = {
    full: `Hello, here is your Munshi Ji agreement explanation. ${pClause} ${sClause} ${oClause} Please review the written agreement carefully before accepting. Listening to this audio is not a legal signature.`,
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
