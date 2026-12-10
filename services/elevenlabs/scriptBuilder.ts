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
 * Deterministically builds concise, 100% localized agreement explanations from
 * structured database fields across English, Hindi, Marathi, Telugu, and Bengali.
 * Concise phrasing keeps ElevenLabs time-to-first-audio fast while preserving every mandatory term.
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

  const hasCustomLateTerms =
    Boolean(v.lateFeeTerms?.trim()) &&
    !/no late[- ]payment fee|no late penalty/i.test(v.lateFeeTerms);
  if (!v.lateFeeTerms || !v.lateFeeTerms.trim()) {
    flaggedAmbiguities.push("Late-payment terms were not specified.");
  }

  const principalStr = formatInr(v.principalInr);
  const totalStr = formatInr(v.totalRepayableInr);
  const instStr = formatInr(v.installmentAmountInr);
  const count = agreement.repayments.length;

  const borrowerFirst = agreement.borrowerName.split(" ")[0] || "Borrower";
  const lenderFirst =
    agreement.lenderOrSponsorName.split(" ")[0] || "Lender";

  if (language === "hi") {
    const freqLabel =
      v.repaymentFrequency === "monthly"
        ? "मासिक"
        : v.repaymentFrequency === "biweekly"
          ? "पाक्षिक"
          : "एकमुश्त";
    const typeLabel =
      v.interestType === "simple" ? "साधारण ब्याज" : "चक्रवृद्धि ब्याज";
    const lateHi = hasCustomLateTerms
      ? v.lateFeeTerms
      : "कोई लेट फीस तय नहीं है; देरी होने पर 3 दिन पहले सूचित करना होगा।";

    const pClause = `मूलधन ${principalStr}, वार्षिक ब्याज दर ${v.interestRatePct} प्रतिशत (${typeLabel}), और कुल देय राशि ${totalStr} है।`;
    const sClause = `अवधि ${v.durationMonths} महीने है। ${freqLabel} ${count} किश्तें, प्रत्येक लगभग ${instStr}। पहली तिथि ${firstDue} और अंतिम तिथि ${lastDue} है।`;
    const sClauseDetailed = `${sClause} सभी देय तिथियाँ: ${allDueDates}।`;
    const oClause = `लेट फीस: ${lateHi} ${borrowerFirst} समय पर भुगतान और कठिनाई में पूर्व सूचना देंगे। ${lenderFirst} बिना किसी धमकी या उत्पीड़न के सम्मानजनक संवाद रखेंगे।`;

    const map: Record<ClauseKey, string> = {
      full: `मुंशी जी समझौता सारांश (संस्करण ${v.versionNumber}): ${pClause} ${sClause} ${oClause} स्वीकार करने से पहले लिखित समझौता पढ़ें; यह ऑडियो हस्ताक्षर नहीं है।`,
      principal_interest: pClause,
      schedule: sClauseDetailed,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "mr") {
    const freqLabel =
      v.repaymentFrequency === "monthly"
        ? "मासिक"
        : v.repaymentFrequency === "biweekly"
          ? "पंधरवड्याची"
          : "एकत्रित";
    const typeLabel =
      v.interestType === "simple" ? "सरळ व्याज" : "चक्रवाढ व्याज";
    const lateMr = hasCustomLateTerms
      ? v.lateFeeTerms
      : "उशिरा शुल्काची तरतूद नाही; उशीर झाल्यास ३ दिवस आधी कळवावे.";

    const pClause = `मुद्दल ${principalStr}, वार्षिक व्याजदर ${v.interestRatePct} टक्के (${typeLabel}), आणि एकूण परतफेड ${totalStr} आहे.`;
    const sClause = `कालावधी ${v.durationMonths} महिने. ${freqLabel} ${count} हप्ते, प्रत्येक अंदाजे ${instStr}. पहिली तारीख ${firstDue} आणि शेवटची तारीख ${lastDue} आहे.`;
    const sClauseDetailed = `${sClause} सर्व तारखा: ${allDueDates}.`;
    const oClause = `उशिरा अटी: ${lateMr} ${borrowerFirst} वेळेवर परतफेड करतील आणि अडचणीत आधी कळवतील. ${lenderFirst} कोणतीही धमकी किंवा छळ न करता सन्मानपूर्वक संवाद ठेवतील.`;

    const map: Record<ClauseKey, string> = {
      full: `मुंशी जी करार सारांश (आवृत्ती ${v.versionNumber}): ${pClause} ${sClause} ${oClause} स्वीकारण्यापूर्वी लिखित करार वाचा; हा ऑडिओ कायदेशीर सही नाही.`,
      principal_interest: pClause,
      schedule: sClauseDetailed,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "te") {
    const freqLabel =
      v.repaymentFrequency === "monthly"
        ? "నెలవారీ"
        : v.repaymentFrequency === "biweekly"
          ? "రెండు వారాలకోసారి"
          : "ఒకేసారి";
    const typeLabel =
      v.interestType === "simple" ? "సాధారణ వడ్డీ" : "చక్రవడ్డీ";
    const lateTe = hasCustomLateTerms
      ? v.lateFeeTerms
      : "ఆలస్యపు రుసుము లేదు; ఆలస్యమైతే 3 రోజుల ముందుగా తెలియజేయాలి.";

    const pClause = `అసలు ${principalStr}, వార్షిక వడ్డీ ${v.interestRatePct} శాతం (${typeLabel}), మొత్తం చెల్లింపు ${totalStr}.`;
    const sClause = `కాలపరిమితి ${v.durationMonths} నెలలు. ${freqLabel} ${count} వాయిదాలు, ఒక్కొక్కటి సుమారు ${instStr}. మొదటి తేదీ ${firstDue}, చివరి తేదీ ${lastDue}.`;
    const sClauseDetailed = `${sClause} అన్ని తేదీలు: ${allDueDates}.`;
    const oClause = `ఆలస్యపు నిబంధనలు: ${lateTe} ${borrowerFirst} సమయానికి చెల్లిస్తారు మరియు ఇబ్బంది ఉంటే ముందుగా తెలుపుతారు. ${lenderFirst} బెదిరింపులు లేకుండా మర్యాదగా వ్యవహరిస్తారు.`;

    const map: Record<ClauseKey, string> = {
      full: `మున్షీ జీ ఒప్పంద సారాంశం (వెర్షన్ ${v.versionNumber}): ${pClause} ${sClause} ${oClause} అంగీకరించే ముందు లిఖిత ఒప్పందాన్ని చదవండి; ఈ ఆడియో సంతకం కాదు.`,
      principal_interest: pClause,
      schedule: sClauseDetailed,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  if (language === "bn") {
    const freqLabel =
      v.repaymentFrequency === "monthly"
        ? "মাসিক"
        : v.repaymentFrequency === "biweekly"
          ? "পাক্ষিক"
          : "এককালীন";
    const typeLabel =
      v.interestType === "simple" ? "সরল সুদ" : "চক্রবৃদ্ধি সুদ";
    const lateBn = hasCustomLateTerms
      ? v.lateFeeTerms
      : "কোনো বিলম্ব ফি নেই; দেরি হলে ৩ দিন আগে জানাতে হবে।";

    const pClause = `মূলধন ${principalStr}, বার্ষিক সুদ ${v.interestRatePct} শতাংশ (${typeLabel}), মোট পরিশোধ ${totalStr}।`;
    const sClause = `মেয়াদ ${v.durationMonths} মাস। ${freqLabel} ${count}টি কিস্তি, প্রতিটি আনুমানিক ${instStr}। প্রথম তারিখ ${firstDue}, শেষ তারিখ ${lastDue}।`;
    const sClauseDetailed = `${sClause} সব তারিখ: ${allDueDates}।`;
    const oClause = `বিলম্বের শর্ত: ${lateBn} ${borrowerFirst} সময়মতো পরিশোধ করবেন এবং অসুবিধা হলে আগে জানাবেন। ${lenderFirst} কোনো হুমকি বা হয়রানি ছাড়া সম্মানজনক আচরণ করবেন।`;

    const map: Record<ClauseKey, string> = {
      full: `মুন্সী জি চুক্তির সারসংক্ষেপ (সংস্করণ ${v.versionNumber}): ${pClause} ${sClause} ${oClause} সম্মতি দেওয়ার আগে লিখিত চুক্তিটি পড়ুন; এই অডিও কোনো স্বাক্ষর নয়।`,
      principal_interest: pClause,
      schedule: sClauseDetailed,
      obligations_late: oClause,
    };
    return { language, clauseKey, scriptText: map[clauseKey], flaggedAmbiguities };
  }

  // English default (concise & fast)
  const lateEn =
    v.lateFeeTerms.trim() || "No late-payment fee specified in this record.";
  const pClause = `Principal is ${principalStr}, annual interest rate is ${v.interestRatePct} percent (${v.interestType} interest), and total repayment is ${totalStr}.`;
  const sClause = `Duration is ${v.durationMonths} months with ${count} ${v.repaymentFrequency.replace("_", " ")} instalment(s) of ${instStr}. First due date is ${firstDue} and final due date is ${lastDue}.`;
  const sClauseDetailed = `${sClause} All due dates: ${allDueDates}.`;
  const oClause = `Late terms: ${lateEn} ${borrowerFirst} agrees to repay on schedule and notify early during hardship. ${lenderFirst} strictly commits to respectful communication with zero threats or harassment.`;

  const map: Record<ClauseKey, string> = {
    full: `Munshi Ji summary for "${agreement.title}" (Version ${v.versionNumber}): ${pClause} ${sClause} ${oClause} Read the written agreement before accepting; audio is not a legal signature.`,
    principal_interest: pClause,
    schedule: sClauseDetailed,
    obligations_late: oClause,
  };

  return {
    language,
    clauseKey,
    scriptText: map[clauseKey],
    flaggedAmbiguities,
  };
}
