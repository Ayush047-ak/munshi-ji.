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
import { PersonaSwitcherBar } from "@/components/ui/PersonaSwitcherBar";
import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";
import type {
  CreditProfile,
  CreditReportFinding,
  PrivateAgreement,
  PurchaseRequest,
  UserPersona,
} from "@/types/munshi";

interface KundaliState {
  activePersona: UserPersona;
  personas: UserPersona[];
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

  const handlePersonaSwitch = async (personaId: string) => {
    await fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personaId }),
    });
    await fetchState();
  };

  const handleReset = async () => {
    await fetch("/api/state", { method: "DELETE" });
    await fetchState();
  };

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

  return (
    <AppShell
      title="Credit Kundali"
      subtitle="Your unified credit-life dashboard—keeping Official Bureau Data, Private Commitments, and Health Guidance strictly separated."
    >
      {state && (
        <PersonaSwitcherBar
          personas={state.personas}
          activePersonaId={state.activePersona.id}
          onSwitch={handlePersonaSwitch}
          onReset={handleReset}
        />
      )}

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
                Strict Data Separation Rule:
              </strong>{" "}
              Private repayments and purchase sponsorships recorded in Munshi Ji{" "}
              <strong>do NOT automatically improve your CIBIL score</strong> and
              are never combined with official bureau history into a single
              blended score.
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* SECTION A: Official Credit Profile */}
            <section className="flex flex-col justify-between rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F2C59]">
                      Section A
                    </p>
                    <h2 className="text-lg font-bold text-[#0F2C59]">
                      Official Credit Profile
                    </h2>
                  </div>
                  <ProvenanceBadge provenance={state.creditProfile.sourceType} />
                </div>

                {state.creditProfile.officialScore === null ? (
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4">
                    <p className="text-sm font-semibold text-[#0F2C59]">
                      No Official Bureau File
                    </p>
                    <p className="mt-1 text-xs text-[#525D6D]">
                      {state.activePersona.fullName} does not have an official
                      bureau score yet. Munshi Ji never fabricates a score.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4">
                    <p className="text-xs text-[#525D6D]">
                      Reported Score ({state.creditProfile.sourceType === "sample_demo" ? "Sample / Demo" : "User Uploaded"})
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
                      ₹{state.creditProfile.outstandingDuesInr.toLocaleString("en-IN")}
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
                <div className="flex items-center justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E7A46]">
                      Section B
                    </p>
                    <h2 className="text-lg font-bold text-[#0F2C59]">
                      Private Commitments
                    </h2>
                  </div>
                  <ProvenanceBadge provenance="sample_demo" />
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
                        Due on {nextInstallment.dueDate} (Instalment #
                        {nextInstallment.installmentNumber})
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-[#525D6D]">
                      No upcoming private instalments recorded.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#525D6D]">
                    Active Records
                  </p>
                  {state.purchaseRequests.map((pr) => (
                    <div
                      key={pr.id}
                      className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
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
                  {state.privateAgreements.map((ag) => (
                    <div
                      key={ag.id}
                      className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0F2C59]">
                          {ag.title}
                        </span>
                        <span className="rounded bg-[#EAF5EE] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#1E7A46]">
                          {ag.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#525D6D]">
                        ₹{ag.currentVersion.principalInr.toLocaleString("en-IN")}{" "}
                        • {ag.borrowerName} / {ag.lenderOrSponsorName}
                      </p>
                    </div>
                  ))}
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
                  Private Lending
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
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3">
                    <p className="font-semibold text-[#0F2C59]">
                      1. CreditStart Education
                    </p>
                    <p className="mt-1 text-[#525D6D]">
                      Completed{" "}
                      <strong>
                        {state.creditStartProgress.completedStepIds.length} / 5
                      </strong>{" "}
                      foundational steps.
                    </p>
                  </div>

                  {state.creditProfile.utilisationPct !== null &&
                    state.creditProfile.utilisationPct > 30 && (
                      <div className="rounded-lg border border-[#B8D4C2] bg-[#EAF5EE] p-3 text-[#1F2937]">
                        <p className="font-semibold text-[#1E7A46]">
                          2. Lower Card Utilisation
                        </p>
                        <p className="mt-1">
                          Current utilisation is{" "}
                          {state.creditProfile.utilisationPct}%. Aim to bring it
                          under 30% before your next billing statement.
                        </p>
                      </div>
                    )}

                  {state.cibilAnalysis.findings.length === 0 && (
                    <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3">
                      <p className="font-semibold text-[#0F2C59]">
                        2. Run Consent-Gated Report Review
                      </p>
                      <p className="mt-1 text-[#525D6D]">
                        Visit CIBIL Improvement to review your demo or uploaded
                        report with explicit consent.
                      </p>
                    </div>
                  )}

                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3">
                    <p className="font-semibold text-[#0F2C59] flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1E7A46]" />
                      <span>Affordability Reminder</span>
                    </p>
                    <p className="mt-1 text-[#525D6D]">
                      Keep total monthly EMI + private reimbursement commitments
                      comfortable relative to your monthly allowance or income.
                    </p>
                  </div>
                </div>

                {/* User-controlled privacy toggles */}
                <div className="rounded-lg border border-[#E4DCCB] p-3.5 space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0F2C59]">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Your Sharing Controls (Default: Private)</span>
                  </p>
                  <label className="flex items-center justify-between text-xs text-[#1F2937]">
                    <span>Allow sharing Official Profile Summary</span>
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
                    <span>Allow sharing Private Commitments Summary</span>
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
