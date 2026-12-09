export type DataProvenance =
  | "user_entered"
  | "sample_demo"
  | "simulated"
  | "verified_external";

export type SupportedLanguage = "en" | "hi" | "mr";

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
  roleLabel: string;
  preferredLanguage: SupportedLanguage;
  creditSegment: "no_history" | "low_score" | "borrower" | "sponsor_lender";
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
  severity: "high" | "medium" | "low";
  title: string;
  plainExplanation: string;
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
  recordedBy: string | null;
  recordedAt: string | null;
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
  lateFeeTerms: string;
  borrowerObligations: string;
  lenderOrSponsorObligations: string;
  otherMaterialTerms: string;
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
  borrowerId: string;
  borrowerName: string;
  purchaseRequestId: string | null;
  status: AgreementStatus;
  currentVersion: AgreementVersion;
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
