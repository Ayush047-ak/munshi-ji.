"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  Shield,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type {
  CreditProfile,
  CreditReportFinding,
  PrivateAgreement,
  PurchaseRequest,
  UserPersona,
} from "@/types/munshi";

interface KundaliState {
  activePersona: UserPersona;
  creditProfile: CreditProfile;
  creditStartProgress: { completedStepIds: string[] };
  cibilAnalysis: {
    findings: CreditReportFinding[];
    paymentReminderEnabled: boolean;
  };
  kundaliSharing: {
    shareOfficialSummary: boolean;
    sharePrivateSummary: boolean;
  };
  purchaseRequests: PurchaseRequest[];
  privateAgreements: PrivateAgreement[];
}

export default function KundaliPage() {
  const [state, setState] = useState<KundaliState | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchState = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      setState((await res.json()) as KundaliState);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const updateSharing = async (
    field: "shareOfficialSummary" | "sharePrivateSummary",
    val: boolean
  ) => {
    if (!state) return;
    const payload = { ...state.kundaliSharing, [field]: val };
    await fetch("/api/kundali/sharing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await fetchState();
  };

  const nextInstallment = state?.privateAgreements
    .flatMap((ag) =>
      ag.repayments
        .filter((r) => r.status !== "paid")
        .map((r) => ({ ...r, agreementTitle: ag.title }))
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  // Build ordered guidance items dynamically so numbering is always 1, 2, 3...
  const guidanceItems: {
    title: string;
    body: string;
    highlight?: boolean;
  }[] = [];

  if (state) {
    guidanceItems.push({
      title: "CreditStart Readiness",
      body: `Completed ${state.creditStartProgress.completedStepIds.length} of 5 foundational steps.`,
    });

    if (
      state.creditProfile.utilisationPct !== null &&
      state.creditProfile.utilisationPct > 30
    ) {
      guidanceItems.push({
        title: "Reduce Credit Utilisation Below 30%",
        body: `Current utilisation is ${state.creditProfile.utilisationPct}%. Paying down balances before statement generation eases utilisation pressure.`,
        highlight: true,
      });
    } else if (
      state.creditProfile.officialScore !== null &&
      state.cibilAnalysis.findings.length === 0
    ) {
      guidanceItems.push({
        title: "Review Uploaded Credit Report",
        body: "Visit CIBIL Improvement to grant consent and review prioritised actions for your credit report.",
      });
    } else if (state.creditProfile.officialScore === null) {
      guidanceItems.push({
        title: "No Official Bureau File Yet",
        body: "Focus on finishing CreditStart and avoiding unnecessary loans. Only consider secured starter options when genuinely needed.",
      });
    }

    if (nextInstallment) {
      guidanceItems.push({
        title: "Upcoming Private Obligation",
        body: `₹${nextInstallment.amountDueInr.toLocaleString("en-IN")} due on ${nextInstallment.dueDate} for "${nextInstallment.agreementTitle}".`,
      });
    }

    guidanceItems.push({
      title: "Monthly Affordability Check",
      body: "Keep total monthly EMIs and private reimbursement obligations well within your regular monthly cash flow.",
    });
  }

  return (
    <AppShell
      title="Credit Kundali"
      subtitle="Your central credit-life overview—keeping Official Credit Profile, Private Commitments, and Credit Health Guidance strictly separated."
    >
      {loading && !state ? (
        <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-sm text-[#525D6D]">
          Loading Credit Kundali...
        </div>
      ) : state ? (
        <div className="space-y-6">
          {/* Critical Separation Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-[#0F2C59]/25 bg-white p-4">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
            <div className="text-xs sm:text-sm text-[#1F2937]">
              <strong className="text-[#0F2C59]">
                Strict Data Separation:
              </strong>{" "}
              Private repayments and purchase sponsorships recorded in Munshi Ji{" "}
              <strong>
                do not automatically appear as official bureau history
              </strong>{" "}
              and are never combined with official bureau records into a single
              credit score.
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* SECTION A: Official Credit Profile */}
            <section className="flex flex-col justify-between rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div className="border-b border-[#E4DCCB] pb-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2C59]">
                    Section A
                  </p>
                  <h2 className="text-lg font-bold text-[#0F2C59]">
                    Official Credit Profile
                  </h2>
                  <p className="text-xs text-[#525D6D]">
                    Account: {state.activePersona.fullName}
                  </p>
                </div>

                {state.creditProfile.officialScore === null ? (
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4">
                    <p className="text-sm font-semibold text-[#0F2C59]">
                      No Official Bureau File
                    </p>
                    <p className="mt-1 text-xs text-[#525D6D]">
                      No bureau report or official score is on file for{" "}
                      {state.activePersona.fullName}. Munshi Ji never invents an
                      official score.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4">
                    <p className="text-xs text-[#525D6D]">
                      Reported Credit Score (
                      {state.creditProfile.sourceType === "user_entered"
                        ? "From Uploaded Report"
                        : "Profile Summary"}
                      )
                    </p>
                    <p className="mt-1 text-4xl font-bold text-[#0F2C59]">
                      {state.creditProfile.officialScore}
                    </p>
                    <p className="mt-1 text-xs text-[#525D6D]">
                      {state.creditProfile.onTimePaymentStatus}
                    </p>
                  </div>
                )}

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E4DCCB] p-3">
                    <dt className="text-[#525D6D]">Active Accounts</dt>
                    <dd className="mt-1 text-base font-bold text-[#0F2C59]">
                      {state.creditProfile.activeAccountsCount}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-[#E4DCCB] p-3">
                    <dt className="text-[#525D6D]">Credit Utilisation</dt>
                    <dd className="mt-1 text-base font-bold text-[#0F2C59]">
                      {state.creditProfile.utilisationPct !== null
                        ? `${state.creditProfile.utilisationPct}%`
                        : "N/A"}
                    </dd>
                  </div>
                  <div className="col-span-2 rounded-lg border border-[#E4DCCB] p-3">
                    <dt className="text-[#525D6D]">Reported Outstanding Dues</dt>
                    <dd className="mt-1 text-base font-bold text-[#0F2C59]">
                      ₹
                      {state.creditProfile.outstandingDuesInr.toLocaleString(
                        "en-IN"
                      )}
                    </dd>
                  </div>
                </dl>

                {state.creditProfile.discrepancies.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="font-semibold flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Report Discrepancy Flagged</span>
                    </p>
                    <p className="mt-1">
                      {state.creditProfile.discrepancies[0]}
                    </p>
                  </div>
                )}
              </div>

              <Link
                href="/cibil-improvement"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0F2C59] px-3 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
              >
                <span>Open CIBIL Improvement</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>

            {/* SECTION B: Private Financial Commitments */}
            <section className="flex flex-col justify-between rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div className="border-b border-[#E4DCCB] pb-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E7A46]">
                    Section B
                  </p>
                  <h2 className="text-lg font-bold text-[#0F2C59]">
                    Private Commitments
                  </h2>
                  <p className="text-xs text-[#525D6D]">
                    Self-reported &amp; mutually documented records
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3">
                    <p className="text-[#525D6D]">Private Agreements</p>
                    <p className="mt-1 text-xl font-bold text-[#0F2C59]">
                      {state.privateAgreements.length}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3">
                    <p className="text-[#525D6D]">Purchase Requests</p>
                    <p className="mt-1 text-xl font-bold text-[#0F2C59]">
                      {state.purchaseRequests.length}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E4DCCB] p-3.5 text-xs">
                  <p className="font-semibold text-[#0F2C59]">
                    Next Private Obligation
                  </p>
                  {nextInstallment ? (
                    <div className="mt-1.5 space-y-1 text-[#1F2937]">
                      <p>{nextInstallment.agreementTitle}</p>
                      <p className="text-base font-bold text-[#1E7A46]">
                        ₹{nextInstallment.amountDueInr.toLocaleString("en-IN")}
                      </p>
                      <p className="text-[#525D6D]">
                        Due {nextInstallment.dueDate} (Instalment #
                        {nextInstallment.installmentNumber})
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-[#525D6D]">
                      No upcoming private instalments scheduled.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#525D6D]">
                    Your Records
                  </p>
                  {state.purchaseRequests.length === 0 &&
                    state.privateAgreements.length === 0 && (
                      <p className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3 text-xs text-[#525D6D]">
                        No private agreements or purchase requests recorded yet.
                      </p>
                    )}

                  {state.purchaseRequests.map((pr) => (
                    <div
                      key={pr.id}
                      className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F2C59]">
                          {pr.itemName}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#0F2C59] border border-[#E4DCCB]">
                          {pr.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#525D6D]">
                        ₹{pr.amountInr.toLocaleString("en-IN")} •{" "}
                        {pr.requesterName} → {pr.sponsorName}
                      </p>
                    </div>
                  ))}

                  {state.privateAgreements.map((ag) => {
                    const paidCount = ag.repayments.filter(
                      (r) => r.status === "paid"
                    ).length;
                    const ackCount = ag.repayments.filter(
                      (r) => r.verificationStatus === "acknowledged"
                    ).length;

                    return (
                      <div
                        key={ag.id}
                        className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F2C59]">
                            {ag.title}
                          </span>
                          <span className="rounded bg-[#EAF5EE] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1E7A46]">
                            {ag.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#525D6D]">
                          ₹
                          {ag.currentVersion.principalInr.toLocaleString(
                            "en-IN"
                          )}{" "}
                          • {paidCount}/{ag.repayments.length} paid (
                          {ackCount} acknowledged)
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/purchase-assistance"
                  className="inline-flex items-center justify-center rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-2.5 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                >
                  Purchase Help
                </Link>
                <Link
                  href="/private-lending"
                  className="inline-flex items-center justify-center rounded-lg bg-[#0F2C59] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#0A2042]"
                >
                  Agreement Tracker
                </Link>
              </div>
            </section>

            {/* SECTION C: Credit Health Guidance + Privacy Controls */}
            <section className="flex flex-col justify-between rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#525D6D]">
                      Section C
                    </p>
                    <h2 className="text-lg font-bold text-[#0F2C59]">
                      Credit Health Guidance
                    </h2>
                  </div>
                  <Sparkles className="h-4 w-4 text-[#1E7A46]" />
                </div>

                <div className="space-y-2.5 text-xs">
                  {guidanceItems.map((item, idx) => (
                    <div
                      key={item.title}
                      className={`rounded-lg border p-3 ${
                        item.highlight
                          ? "border-[#B8D4C2] bg-[#EAF5EE] text-[#1F2937]"
                          : "border-[#E4DCCB] bg-[#FAF6EE] text-[#1F2937]"
                      }`}
                    >
                      <p
                        className={`font-semibold flex items-center gap-1.5 ${
                          item.highlight ? "text-[#1E7A46]" : "text-[#0F2C59]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {idx + 1}. {item.title}
                        </span>
                      </p>
                      <p className="mt-1 text-[#525D6D]">{item.body}</p>
                    </div>
                  ))}
                </div>

                {/* User-controlled privacy toggles */}
                <div className="rounded-lg border border-[#E4DCCB] p-3.5 space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F2C59]">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Third-Party Sharing Controls (Default: Private)</span>
                  </p>
                  <label className="flex items-center justify-between text-xs text-[#1F2937]">
                    <span>Share Official Profile Summary</span>
                    <input
                      type="checkbox"
                      checked={state.kundaliSharing.shareOfficialSummary}
                      onChange={(e) =>
                        updateSharing("shareOfficialSummary", e.target.checked)
                      }
                      className="h-4 w-4 accent-[#1E7A46]"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-[#1F2937]">
                    <span>Share Private Commitments Summary</span>
                    <input
                      type="checkbox"
                      checked={state.kundaliSharing.sharePrivateSummary}
                      onChange={(e) =>
                        updateSharing("sharePrivateSummary", e.target.checked)
                      }
                      className="h-4 w-4 accent-[#1E7A46]"
                    />
                  </label>
                </div>
              </div>

              <Link
                href="/credit-start"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-3 py-2 text-xs font-semibold text-[#1E7A46] hover:bg-[#dcf0e3]"
              >
                <span>Continue CreditStart Checklist</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
