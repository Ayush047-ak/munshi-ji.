export type DataProvenance =
  | "user_entered"
  | "sample_demo"
  | "simulated"
  | "verified_external";

export type SupportedLanguage = "en" | "hi" | "mr" | "te" | "bn";

export type InterestType = "simple" | "compound";

export type RepaymentFrequency = "monthly" | "biweekly" | "one_time";

export type AgreementType = "private_loan" | "purchase_reimbursement";

export type AgreementStatus =
  | "draft"
  | "pending_acceptance"
  | "active"
  | "disputed"
  | "settled";

export type PurchaseRequestStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "simulated_purchased"
  | "completed";

export interface UserPersona {
  id: string;
  fullName: string;
  email: string;
  roleLabel: string;
  preferredLanguage: SupportedLanguage;
  creditSegment: "no_history" | "low_score" | "borrower" | "sponsor_lender";
  isEvaluatorDemo?: boolean;
}

export interface CreditProfile {
  id: string;
  userId: string;
  sourceType: DataProvenance;
  officialScore: number | null;
  utilisationPct: number | null;
  activeAccountsCount: number;
  onTimePaymentStatus: string;
  outstandingDuesInr: number;
  accounts: {
    accountLabel: string;
    type: string;
    balanceInr: number;
    limitInr: number;
    status: string;
    missedPayments: number;
  }[];
  discrepancies: string[];
  updatedAt: string;
}

export interface CreditReportFinding {
  id: string;
  priority: 1 | 2 | 3;
  severity: "high" | "medium" | "low";
  title: string;
  officialFact: string;
  aiObservation: string;
  recommendedAction: string;
  isDisputeCandidate: boolean;
}

export interface PurchaseRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  sponsorId: string;
  sponsorName: string;
  itemName: string;
  merchant: string;
  amountInr: number;
  proposedTenureMonths: number;
  proposedNote: string;
  status: PurchaseRequestStatus;
  simulatedPurchaseConfirmed: boolean;
  simulatedConfirmedAt: string | null;
  agreementId: string | null;
  provenance: DataProvenance;
  createdAt: string;
}

export type RepaymentVerificationStatus =
  | "upcoming"
  | "self_reported"
  | "acknowledged"
  | "overdue";

export interface RepaymentInstallment {
  id: string;
  agreementId: string;
  installmentNumber: number;
  dueDate: string;
  amountDueInr: number;
  amountPaidInr: number;
  paymentReference: string | null;
  receiptNote: string | null;
  status: "upcoming" | "paid" | "overdue";
  verificationStatus: RepaymentVerificationStatus;
  recordedBy: string | null;
  recordedAt: string | null;
  acknowledgedBy: string | null;
  acknowledgedAt: string | null;
}

export interface AgreementVersion {
  id: string;
  agreementId: string;
  versionNumber: number;
  principalInr: number;
  interestRatePct: number;
  interestType: InterestType;
  durationMonths: number;
  repaymentFrequency: RepaymentFrequency;
  installmentAmountInr: number;
  totalRepayableInr: number;
  lawfulChargesNote: string;
  paymentArrangement: string;
  lateFeeTerms: string;
  defaultProvisions: string;
  borrowerObligations: string;
  lenderOrSponsorObligations: string;
  otherMaterialTerms: string;
  calculationAssumptions: string;
  lenderOrSponsorAcceptedAt: string | null;
  borrowerAcceptedAt: string | null;
  createdAt: string;
}

export interface PrivateAgreement {
  id: string;
  title: string;
  agreementType: AgreementType;
  lenderOrSponsorId: string;
  lenderOrSponsorName: string;
  lenderOrSponsorContact: string;
  borrowerId: string;
  borrowerName: string;
  borrowerContact: string;
  purchaseRequestId: string | null;
  outsideAgreedConfirmed: boolean;
  status: AgreementStatus;
  currentVersion: AgreementVersion;
  versionHistory: AgreementVersion[];
  repayments: RepaymentInstallment[];
  provenance: DataProvenance;
  createdAt: string;
}

export interface DisputeRecord {
  id: string;
  agreementId: string;
  raisedById: string;
  raisedByName: string;
  category: string;
  description: string;
  evidenceNote: string;
  counterpartyResponse: string | null;
  respondedByName: string | null;
  respondedAt: string | null;
  status: "open" | "under_review" | "resolved";
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | "agreement_invite"
    | "agreement_accepted"
    | "agreement_version_changed"
    | "repayment_recorded"
    | "repayment_acknowledged"
    | "dispute_update"
    | "purchase_request"
    | "reminder";
  title: string;
  body: string;
  linkHref: string;
  read: boolean;
  createdAt: string;
}
