import type {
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
}

export function createInitialDemoDatabase(): MunshiDatabase {
  const now = new Date().toISOString();

  return {
    personas: [
      {
        id: "raju",
        fullName: "Raju Sharma",
        roleLabel: "Student & Borrower (Demo)",
        preferredLanguage: "hi",
        creditSegment: "low_score",
      },
      {
        id: "ananya",
        fullName: "Ananya Verma",
        roleLabel: "First-Time User / No History (Demo)",
        preferredLanguage: "en",
        creditSegment: "no_history",
      },
      {
        id: "vikram",
        fullName: "Vikram Mehta",
        roleLabel: "Trusted Sponsor & Lender (Demo)",
        preferredLanguage: "mr",
        creditSegment: "sponsor_lender",
      },
    ],
    creditProfiles: {
      raju: {
        id: "cp-raju",
        userId: "raju",
        sourceType: "sample_demo",
        officialScore: 650,
        utilisationPct: 58,
        activeAccountsCount: 2,
        onTimePaymentStatus: "1 missed payment in last 12 months",
        outstandingDuesInr: 17400,
        accounts: [
          {
            accountLabel: "Starter Credit Card (Demo Bank)",
            type: "Credit Card",
            balanceInr: 14500,
            limitInr: 25000,
            status: "Active",
            missedPayments: 1,
          },
          {
            accountLabel: "Consumer Durable EMI (Demo Finance)",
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
      ananya: {
        id: "cp-ananya",
        userId: "ananya",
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
            accountLabel: "Primary Credit Card (Demo Bank)",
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
        completedStepIds: ["understand_score"],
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
        paymentReminderEnabled: true,
      },
      ananya: {
        consentGranted: false,
        consentGrantedAt: null,
        lastAnalyzedSource: null,
        lastFileName: null,
        findings: [],
        discrepancies: [],
        paymentReminderEnabled: false,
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
    purchaseRequests: [
      {
        id: "pr-raju-laptop",
        requesterId: "raju",
        requesterName: "Raju Sharma",
        sponsorId: "vikram",
        sponsorName: "Vikram Mehta",
        itemName: "Study & Coding Laptop (16GB RAM, 512GB SSD)",
        merchant: "Trusted Electronics Store (Demo)",
        amountInr: 50000,
        proposedTenureMonths: 10,
        proposedNote:
          "Need a laptop for semester projects and internship prep. Will reimburse ₹5,000/month by the 5th of every month.",
        status: "pending",
        simulatedPurchaseConfirmed: false,
        simulatedConfirmedAt: null,
        agreementId: null,
        provenance: "sample_demo",
        createdAt: now,
      },
    ],
    privateAgreements: [
      {
        id: "agr-demo-1",
        title: "Semester Exam & Hostel Support Loan",
        agreementType: "private_loan",
        lenderOrSponsorId: "vikram",
        lenderOrSponsorName: "Vikram Mehta",
        borrowerId: "raju",
        borrowerName: "Raju Sharma",
        purchaseRequestId: null,
        status: "active",
        provenance: "sample_demo",
        createdAt: now,
        currentVersion: {
          id: "ver-demo-1",
          agreementId: "agr-demo-1",
          versionNumber: 1,
          principalInr: 12000,
          interestRatePct: 6,
          interestType: "simple",
          durationMonths: 6,
          repaymentFrequency: "monthly",
          installmentAmountInr: 2060,
          totalRepayableInr: 12360,
          lateFeeTerms:
            "No late penalty fee; borrower must notify lender 3 days ahead if delayed.",
          borrowerObligations:
            "Repay ₹2,060 monthly on the 10th via UPI or bank transfer and upload the transaction reference.",
          lenderOrSponsorObligations:
            "Acknowledge verified payment references within 48 hours and maintain accurate receipt notes.",
          otherMaterialTerms:
            "Private known-party agreement documented for transparency. Not a regulated NBFC-P2P loan.",
          lenderOrSponsorAcceptedAt: now,
          borrowerAcceptedAt: now,
          createdAt: now,
        },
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
            recordedBy: "Raju Sharma",
            recordedAt: now,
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
            recordedBy: null,
            recordedAt: null,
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
            recordedBy: null,
            recordedAt: null,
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
            recordedBy: null,
            recordedAt: null,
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
            recordedBy: null,
            recordedAt: null,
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
            recordedBy: null,
            recordedAt: null,
          },
        ],
      },
    ],
    disputes: [],
    auditLogs: [
      {
        id: "audit-seed-1",
        actorName: "Vikram Mehta & Raju Sharma",
        entityType: "private_agreement",
        entityId: "agr-demo-1",
        action: "dual_acceptance_completed",
        summary:
          "Both parties independently reviewed and accepted Semester Exam & Hostel Support Loan (v1).",
        createdAt: now,
      },
    ],
  };
}
