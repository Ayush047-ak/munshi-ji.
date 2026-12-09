import type {
  AppNotification,
  AuditLogEntry,
  CreditProfile,
  CreditReportFinding,
  DisputeRecord,
  PrivateAgreement,
  PurchaseRequest,
  UserPersona,
} from "@/types/munshi";

export interface CreditStartProgress {
  completedStepIds: string[];
  updatedAt: string;
}

export interface CibilConsentAndAnalysis {
  consentGranted: boolean;
  consentGrantedAt: string | null;
  lastAnalyzedSource: "sample_demo" | "user_entered" | null;
  lastFileName: string | null;
  findings: CreditReportFinding[];
  discrepancies: string[];
  paymentReminderEnabled: boolean;
}

export interface KundaliSharingPrefs {
  shareOfficialSummary: boolean;
  sharePrivateSummary: boolean;
}

export interface MunshiDatabase {
  personas: UserPersona[];
  creditProfiles: Record<string, CreditProfile>;
  creditStartProgress: Record<string, CreditStartProgress>;
  cibilAnalysis: Record<string, CibilConsentAndAnalysis>;
  kundaliSharing: Record<string, KundaliSharingPrefs>;
  purchaseRequests: PurchaseRequest[];
  privateAgreements: PrivateAgreement[];
  disputes: DisputeRecord[];
  auditLogs: AuditLogEntry[];
  notifications: AppNotification[];
}

export const LENDER_NO_HARASSMENT_CLAUSE =
  "I agree to communicate respectfully with the other party. I will not use threats, intimidation, harassment, public shaming or unlawful recovery methods. If a repayment dispute or default occurs, I will first use the agreed grievance-resolution process and may seek assistance through lawful remedies.";

export const BORROWER_COMMITMENT_CLAUSE =
  "I agree to repay the principal, interest and other expressly agreed lawful charges according to the repayment schedule. If an unforeseen financial difficulty arises, I will inform the other party and Munshi Ji as early as reasonably possible and discuss a mutually acceptable solution. Any change to the repayment terms will require the parties' agreement.";

export function createInitialDemoDatabase(): MunshiDatabase {
  const now = new Date().toISOString();

  const ananyaLoanVersion = {
    id: "ver-demo-1",
    agreementId: "agr-demo-1",
    versionNumber: 1,
    principalInr: 12000,
    interestRatePct: 6,
    interestType: "simple" as const,
    durationMonths: 6,
    repaymentFrequency: "monthly" as const,
    installmentAmountInr: 2060,
    totalRepayableInr: 12360,
    lawfulChargesNote: "No additional processing or administrative charges.",
    paymentArrangement: "Direct UPI / Bank transfer between known parties.",
    lateFeeTerms:
      "No late penalty fee specified; borrower must notify the lender at least 3 days ahead if delayed.",
    defaultProvisions:
      "In case of prolonged non-payment, parties first resolve via the in-app grievance log before seeking lawful remedies.",
    borrowerObligations: BORROWER_COMMITMENT_CLAUSE,
    lenderOrSponsorObligations: LENDER_NO_HARASSMENT_CLAUSE,
    otherMaterialTerms:
      "Documented privately between known parties who agreed terms outside Munshi Ji. Not an RBI-regulated NBFC-P2P loan.",
    calculationAssumptions:
      "Simple annual interest = Principal × Rate% × (Months / 12). ₹12,000 × 6% × (6/12) = ₹360; Total = ₹12,360 across 6 equal monthly instalments of ₹2,060.",
    lenderOrSponsorAcceptedAt: now,
    borrowerAcceptedAt: now,
    createdAt: now,
  };

  return {
    personas: [
      {
        id: "raju",
        fullName: "Raju Sharma",
        email: "raju.sharma@example.in",
        roleLabel: "Student — No Credit History",
        preferredLanguage: "hi",
        creditSegment: "no_history",
        isEvaluatorDemo: true,
      },
      {
        id: "ananya",
        fullName: "Ananya Verma",
        email: "ananya.verma@example.in",
        roleLabel: "Young Professional — Existing Credit Profile",
        preferredLanguage: "en",
        creditSegment: "low_score",
        isEvaluatorDemo: true,
      },
      {
        id: "vikram",
        fullName: "Vikram Mehta",
        email: "vikram.mehta@example.in",
        roleLabel: "Trusted Sponsor & Known Counterparty",
        preferredLanguage: "mr",
        creditSegment: "sponsor_lender",
        isEvaluatorDemo: true,
      },
    ],
    creditProfiles: {
      // Raju strictly has NO credit history and NO invented CIBIL score
      raju: {
        id: "cp-raju",
        userId: "raju",
        sourceType: "sample_demo",
        officialScore: null,
        utilisationPct: null,
        activeAccountsCount: 0,
        onTimePaymentStatus: "No formal credit file yet",
        outstandingDuesInr: 0,
        accounts: [],
        discrepancies: [],
        updatedAt: now,
      },
      // Ananya has an existing credit profile (650) for CIBIL Improvement walkthrough
      ananya: {
        id: "cp-ananya",
        userId: "ananya",
        sourceType: "sample_demo",
        officialScore: 650,
        utilisationPct: 58,
        activeAccountsCount: 2,
        onTimePaymentStatus: "1 missed payment in last 12 months",
        outstandingDuesInr: 17400,
        accounts: [
          {
            accountLabel: "Starter Credit Card (Sample Bank)",
            type: "Credit Card",
            balanceInr: 14500,
            limitInr: 25000,
            status: "Active",
            missedPayments: 1,
          },
          {
            accountLabel: "Consumer Durable EMI (Sample Finance)",
            type: "Consumer Loan",
            balanceInr: 2900,
            limitInr: 12000,
            status: "Active",
            missedPayments: 0,
          },
        ],
        discrepancies: [
          "Closed phone EMI account from 2024 still listed as active with ₹0 balance (candidate for official bureau dispute).",
        ],
        updatedAt: now,
      },
      vikram: {
        id: "cp-vikram",
        userId: "vikram",
        sourceType: "sample_demo",
        officialScore: 782,
        utilisationPct: 16,
        activeAccountsCount: 3,
        onTimePaymentStatus: "100% on-time (last 24 months)",
        outstandingDuesInr: 24000,
        accounts: [
          {
            accountLabel: "Primary Credit Card (Sample Bank)",
            type: "Credit Card",
            balanceInr: 24000,
            limitInr: 150000,
            status: "Active",
            missedPayments: 0,
          },
        ],
        discrepancies: [],
        updatedAt: now,
      },
    },
    creditStartProgress: {
      raju: {
        completedStepIds: ["understand_score", "utilisation_rule"],
        updatedAt: now,
      },
      ananya: {
        completedStepIds: [
          "understand_score",
          "utilisation_rule",
          "on_time_habit",
        ],
        updatedAt: now,
      },
      vikram: {
        completedStepIds: [
          "understand_score",
          "utilisation_rule",
          "on_time_habit",
          "avoid_unnecessary_loans",
          "secured_option_basics",
        ],
        updatedAt: now,
      },
    },
    cibilAnalysis: {
      raju: {
        consentGranted: false,
        consentGrantedAt: null,
        lastAnalyzedSource: null,
        lastFileName: null,
        findings: [],
        discrepancies: [],
        paymentReminderEnabled: false,
      },
      ananya: {
        consentGranted: false,
        consentGrantedAt: null,
        lastAnalyzedSource: null,
        lastFileName: null,
        findings: [],
        discrepancies: [],
        paymentReminderEnabled: true,
      },
      vikram: {
        consentGranted: false,
        consentGrantedAt: null,
        lastAnalyzedSource: null,
        lastFileName: null,
        findings: [],
        discrepancies: [],
        paymentReminderEnabled: true,
      },
    },
    kundaliSharing: {
      raju: {
        shareOfficialSummary: false,
        sharePrivateSummary: false,
      },
      ananya: {
        shareOfficialSummary: false,
        sharePrivateSummary: false,
      },
      vikram: {
        shareOfficialSummary: false,
        sharePrivateSummary: false,
      },
    },
    // Raju's ₹50,000 laptop request -> Vikram (consistent sponsor journey)
    purchaseRequests: [
      {
        id: "pr-raju-laptop",
        requesterId: "raju",
        requesterName: "Raju Sharma",
        sponsorId: "vikram",
        sponsorName: "Vikram Mehta",
        itemName: "Study & Coding Laptop (16GB RAM, 512GB SSD)",
        merchant: "Authorized Electronics Store",
        amountInr: 50000,
        proposedTenureMonths: 10,
        proposedNote:
          "Need a laptop for semester coursework and internship prep. Proposing ₹5,000/month reimbursement by the 5th of every month.",
        status: "pending",
        simulatedPurchaseConfirmed: false,
        simulatedConfirmedAt: null,
        agreementId: null,
        provenance: "sample_demo",
        createdAt: now,
      },
    ],
    // Separate Private Agreement Tracker record between Ananya & Vikram (not mixed into Raju's laptop journey)
    privateAgreements: [
      {
        id: "agr-demo-1",
        title: "Relocation Deposit Support Agreement",
        agreementType: "private_loan",
        lenderOrSponsorId: "vikram",
        lenderOrSponsorName: "Vikram Mehta",
        lenderOrSponsorContact: "vikram.mehta@example.in",
        borrowerId: "ananya",
        borrowerName: "Ananya Verma",
        borrowerContact: "ananya.verma@example.in",
        purchaseRequestId: null,
        outsideAgreedConfirmed: true,
        status: "active",
        provenance: "sample_demo",
        createdAt: now,
        currentVersion: ananyaLoanVersion,
        versionHistory: [ananyaLoanVersion],
        repayments: [
          {
            id: "rep-demo-1",
            agreementId: "agr-demo-1",
            installmentNumber: 1,
            dueDate: "2026-11-10",
            amountDueInr: 2060,
            amountPaidInr: 2060,
            paymentReference: "UPI-REF-8841209",
            receiptNote: "Paid on time via UPI.",
            status: "paid",
            verificationStatus: "acknowledged",
            recordedBy: "Ananya Verma",
            recordedAt: now,
            acknowledgedBy: "Vikram Mehta",
            acknowledgedAt: now,
          },
          {
            id: "rep-demo-2",
            agreementId: "agr-demo-1",
            installmentNumber: 2,
            dueDate: "2026-12-10",
            amountDueInr: 2060,
            amountPaidInr: 0,
            paymentReference: null,
            receiptNote: null,
            status: "upcoming",
            verificationStatus: "upcoming",
            recordedBy: null,
            recordedAt: null,
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
          {
            id: "rep-demo-3",
            agreementId: "agr-demo-1",
            installmentNumber: 3,
            dueDate: "2027-01-10",
            amountDueInr: 2060,
            amountPaidInr: 0,
            paymentReference: null,
            receiptNote: null,
            status: "upcoming",
            verificationStatus: "upcoming",
            recordedBy: null,
            recordedAt: null,
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
          {
            id: "rep-demo-4",
            agreementId: "agr-demo-1",
            installmentNumber: 4,
            dueDate: "2027-02-10",
            amountDueInr: 2060,
            amountPaidInr: 0,
            paymentReference: null,
            receiptNote: null,
            status: "upcoming",
            verificationStatus: "upcoming",
            recordedBy: null,
            recordedAt: null,
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
          {
            id: "rep-demo-5",
            agreementId: "agr-demo-1",
            installmentNumber: 5,
            dueDate: "2027-03-10",
            amountDueInr: 2060,
            amountPaidInr: 0,
            paymentReference: null,
            receiptNote: null,
            status: "upcoming",
            verificationStatus: "upcoming",
            recordedBy: null,
            recordedAt: null,
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
          {
            id: "rep-demo-6",
            agreementId: "agr-demo-1",
            installmentNumber: 6,
            dueDate: "2027-04-10",
            amountDueInr: 2060,
            amountPaidInr: 0,
            paymentReference: null,
            receiptNote: null,
            status: "upcoming",
            verificationStatus: "upcoming",
            recordedBy: null,
            recordedAt: null,
            acknowledgedBy: null,
            acknowledgedAt: null,
          },
        ],
      },
    ],
    disputes: [],
    auditLogs: [
      {
        id: "audit-seed-1",
        actorName: "Vikram Mehta & Ananya Verma",
        entityType: "private_agreement",
        entityId: "agr-demo-1",
        action: "dual_acceptance_completed",
        summary:
          "Both parties independently reviewed and accepted Relocation Deposit Support Agreement (v1).",
        createdAt: now,
      },
    ],
    notifications: [
      {
        id: "notif-vikram-laptop",
        userId: "vikram",
        type: "purchase_request",
        title: "New Purchase Assistance Request",
        body: "Raju Sharma requested purchase sponsorship for a ₹50,000 Study & Coding Laptop.",
        linkHref: "/purchase-assistance",
        read: false,
        createdAt: now,
      },
      {
        id: "notif-ananya-due",
        userId: "ananya",
        type: "reminder",
        title: "Upcoming Instalment Reminder",
        body: "Instalment #2 (₹2,060) for Relocation Deposit Support Agreement is due on 2026-12-10.",
        linkHref: "/private-lending",
        read: false,
        createdAt: now,
      },
      {
        id: "notif-raju-start",
        userId: "raju",
        type: "reminder",
        title: "Continue Your CreditStart Checklist",
        body: "Complete the remaining 3 foundational lessons in CreditStart before applying for any credit product.",
        linkHref: "/credit-start",
        read: false,
        createdAt: now,
      },
    ],
  };
}
