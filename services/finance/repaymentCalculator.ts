import type {
  InterestType,
  RepaymentFrequency,
  RepaymentInstallment,
} from "@/types/munshi";

export interface ScheduleCalculationInput {
  principalInr: number;
  interestRatePct: number;
  interestType: InterestType;
  durationMonths: number;
  repaymentFrequency: RepaymentFrequency;
  startDateIso?: string;
}

export interface ScheduleCalculationResult {
  totalInterestInr: number;
  totalRepayableInr: number;
  installmentCount: number;
  installmentAmountInr: number;
  installments: Omit<RepaymentInstallment, "id" | "agreementId">[];
}

function addDaysIso(base: Date, days: number): string {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function addMonthsIso(base: Date, months: number): string {
  const d = new Date(base.getTime());
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * Deterministic calculator for private loan & reimbursement schedules.
 * Guarantees that the sum of scheduled installments equals totalRepayableInr.
 */
export function calculateRepaymentSchedule(
  input: ScheduleCalculationInput
): ScheduleCalculationResult {
  const principal = Math.max(0, Math.round(input.principalInr * 100) / 100);
  const annualRate = Math.max(0, input.interestRatePct);
  const months = Math.max(1, Math.round(input.durationMonths));

  let totalRepayable = principal;
  if (annualRate > 0) {
    if (input.interestType === "simple") {
      const interest = principal * (annualRate / 100) * (months / 12);
      totalRepayable = principal + interest;
    } else {
      const monthlyRate = annualRate / 100 / 12;
      totalRepayable = principal * Math.pow(1 + monthlyRate, months);
    }
  }

  totalRepayable = Math.round(totalRepayable);
  const totalInterestInr = Math.max(0, totalRepayable - Math.round(principal));

  let installmentCount = months;
  if (input.repaymentFrequency === "biweekly") {
    installmentCount = Math.max(1, months * 2);
  } else if (input.repaymentFrequency === "one_time") {
    installmentCount = 1;
  }

  const baseInstallment = Math.floor(totalRepayable / installmentCount);
  const remainder = totalRepayable - baseInstallment * installmentCount;

  const baseDate = input.startDateIso
    ? new Date(input.startDateIso)
    : new Date();

  const installments: Omit<RepaymentInstallment, "id" | "agreementId">[] = [];

  for (let i = 1; i <= installmentCount; i++) {
    const amountDue =
      i === installmentCount ? baseInstallment + remainder : baseInstallment;

    let dueDate: string;
    if (input.repaymentFrequency === "one_time") {
      dueDate = addMonthsIso(baseDate, months);
    } else if (input.repaymentFrequency === "biweekly") {
      dueDate = addDaysIso(baseDate, i * 14);
    } else {
      dueDate = addMonthsIso(baseDate, i);
    }

    installments.push({
      installmentNumber: i,
      dueDate,
      amountDueInr: amountDue,
      amountPaidInr: 0,
      paymentReference: null,
      receiptNote: null,
      status: "upcoming",
      verificationStatus: "upcoming",
      recordedBy: null,
      recordedAt: null,
      acknowledgedBy: null,
      acknowledgedAt: null,
    });
  }

  return {
    totalInterestInr,
    totalRepayableInr: totalRepayable,
    installmentCount,
    installmentAmountInr: baseInstallment,
    installments,
  };
}
