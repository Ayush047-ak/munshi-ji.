"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AgreementVoicePlayer } from "@/components/voice/AgreementVoicePlayer";
import { PersonaSwitcherBar } from "@/components/ui/PersonaSwitcherBar";
import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";
import { calculateRepaymentSchedule } from "@/services/finance/repaymentCalculator";
import type {
  AuditLogEntry,
  DisputeRecord,
  InterestType,
  PrivateAgreement,
  RepaymentFrequency,
  UserPersona,
} from "@/types/munshi";

interface StateResponse {
  activePersona: UserPersona;
  personas: UserPersona[];
  privateAgreements: PrivateAgreement[];
  disputes: DisputeRecord[];
  auditLogs: AuditLogEntry[];
}

function PrivateLendingContent() {
  const searchParams = useSearchParams();
  const initialAgreementId = searchParams.get("agreementId");

  const [state, setState] = useState<StateResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialAgreementId
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [counterpartyId, setCounterpartyId] = useState("");
  const [creatorRole, setCreatorRole] = useState<"lender" | "borrower">(
    "borrower"
  );
  const [principalInr, setPrincipalInr] = useState("15000");
  const [interestRatePct, setInterestRatePct] = useState("8");
  const [interestType, setInterestType] = useState<InterestType>("simple");
  const [durationMonths, setDurationMonths] = useState("6");
  const [repaymentFrequency, setRepaymentFrequency] =
    useState<RepaymentFrequency>("monthly");
  const [lateFeeTerms, setLateFeeTerms] = useState("");
  const [otherMaterialTerms, setOtherMaterialTerms] = useState("");

  // Repayment recording state
  const [paymentRefs, setPaymentRefs] = useState<Record<string, string>>({});
  const [receiptNotes, setReceiptNotes] = useState<Record<string, string>>({});

  // Dispute form state
  const [disputeCategory, setDisputeCategory] = useState(
    "Payment Reference Mismatch"
  );
  const [disputeDesc, setDisputeDesc] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as StateResponse;
      setState(data);
      const other = data.personas.find((p) => p.id !== data.activePersona.id);
      if (other && (!counterpartyId || counterpartyId === data.activePersona.id)) {
        setCounterpartyId(other.id);
      }
      setSelectedId((prev) => {
        if (prev && data.privateAgreements.some((a) => a.id === prev)) {
          return prev;
        }
        return data.privateAgreements[0]?.id ?? null;
      });
    }
  }, [counterpartyId]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const previewSchedule = useMemo(() => {
    const p = Number(principalInr) || 0;
    const r = Number(interestRatePct) || 0;
    const m = Math.max(1, Number(durationMonths) || 1);
    return calculateRepaymentSchedule({
      principalInr: p,
      interestRatePct: r,
      interestType,
      durationMonths: m,
      repaymentFrequency,
    });
  }, [
    principalInr,
    interestRatePct,
    interestType,
    durationMonths,
    repaymentFrequency,
  ]);

  const selectedAgreement =
    state?.privateAgreements.find((a) => a.id === selectedId) ??
    state?.privateAgreements[0] ??
    null;

  const handlePersonaSwitch = async (personaId: string) => {
    setError(null);
    setMessage(null);
    await fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personaId }),
    });
    await fetchState();
  };

  const handleReset = async () => {
    setError(null);
    setMessage(null);
    await fetch("/api/state", { method: "DELETE" });
    await fetchState();
  };

  const handleCreateAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/agreements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          counterpartyId,
          creatorRole,
          principalInr: Number(principalInr),
          interestRatePct: Number(interestRatePct),
          interestType,
          durationMonths: Number(durationMonths),
          repaymentFrequency,
          lateFeeTerms,
          otherMaterialTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create agreement.");
      setSelectedId(data.agreement.id);
      setShowCreateForm(false);
      setTitle("");
      setLateFeeTerms("");
      setOtherMaterialTerms("");
      setMessage(
        "Agreement created! The counterparty must now independently review and accept the terms."
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async (agreementId: string) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/agreements/${agreementId}/accept`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Acceptance failed.");
      setMessage(
        data.agreement.status === "active"
          ? "Dual acceptance complete! This agreement is now active."
          : "Your acceptance has been recorded. Waiting for the other party."
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Acceptance failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRecordRepayment = async (
    agreementId: string,
    installmentId: string
  ) => {
    const ref = (paymentRefs[installmentId] || "").trim();
    if (ref.length < 3) {
      setError("Enter a payment reference (at least 3 characters) first.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/agreements/${agreementId}/repayments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          installmentId,
          paymentReference: ref,
          receiptNote: receiptNotes[installmentId] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record payment.");
      setMessage("Repayment reference recorded and added to audit history.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record payment.");
    } finally {
      setBusy(false);
    }
  };

  const handleRaiseDispute = async (e: React.FormEvent, agreementId: string) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/agreements/${agreementId}/disputes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: disputeCategory,
          description: disputeDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit dispute.");
      setDisputeDesc("");
      setMessage("Structured dispute logged respectfully for review.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dispute submission failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Private Lending & Borrowing"
      subtitle="Document known-party loans and purchase reimbursements with dual acceptance, schedules, receipts, and neutral dispute records."
    >
      {state && (
        <PersonaSwitcherBar
          personas={state.personas}
          activePersonaId={state.activePersona.id}
          onSwitch={handlePersonaSwitch}
          onReset={handleReset}
          busy={busy}
        />
      )}

      {/* Compliance Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#E4DCCB] bg-white p-4 text-xs text-[#1F2937]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
        <p>
          <strong className="text-[#0F2C59]">
            Documentation Only (Known Parties):
          </strong>{" "}
          Munshi Ji is not a licensed lender or NBFC-P2P marketplace, never
          matches strangers, and never holds or disburses funds. Private
          repayments tracked here do not automatically affect CIBIL scores.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-lg border border-[#B8D4C2] bg-[#EAF5EE] p-3 text-sm text-[#1E7A46]">
          {message}
        </div>
      )}

      {state && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F2C59]">
              Agreements for {state.activePersona.fullName}
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2042]"
            >
              <Plus className="h-4 w-4" />
              <span>
                {showCreateForm ? "Close Draft Form" : "New Private Agreement"}
              </span>
            </button>
          </div>

          {/* Create Private Agreement Drawer */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateAgreement}
              className="rounded-xl border border-[#0F2C59]/30 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E4DCCB] pb-3">
                <h3 className="text-base font-semibold text-[#0F2C59]">
                  Draft Known-Party Loan Agreement
                </h3>
                <ProvenanceBadge provenance="user_entered" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Agreement Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Semester Fee Bridge Loan"
                    className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Your Role
                  </label>
                  <select
                    value={creatorRole}
                    onChange={(e) =>
                      setCreatorRole(e.target.value as "lender" | "borrower")
                    }
                    className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                  >
                    <option value="borrower">I am the Borrower</option>
                    <option value="lender">I am the Lender</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Known Counterparty
                  </label>
                  <select
                    value={counterpartyId}
                    onChange={(e) => setCounterpartyId(e.target.value)}
                    className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                  >
                    {state.personas
                      .filter((p) => p.id !== state.activePersona.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Principal Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={2000000}
                    required
                    value={principalInr}
                    onChange={(e) => setPrincipalInr(e.target.value)}
                    className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Annual Interest Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={36}
                    required
                    value={interestRatePct}
                    onChange={(e) => setInterestRatePct(e.target.value)}
                    className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Interest Calculation
                  </label>
                  <select
                    value={interestType}
                    onChange={(e) =>
                      setInterestType(e.target.value as InterestType)
                    }
                    className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                  >
                    <option value="simple">Simple Interest</option>
                    <option value="compound">
                      Compound Interest (Monthly)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Duration (Months)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={durationMonths}
                    onChange={(e) => setDurationMonths(e.target.value)}
                    className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Repayment Frequency
                  </label>
                  <select
                    value={repaymentFrequency}
                    onChange={(e) =>
                      setRepaymentFrequency(
                        e.target.value as RepaymentFrequency
                      )
                    }
                    className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="biweekly">Bi-Weekly (Every 14 Days)</option>
                    <option value="one_time">One-Time at Maturity</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                    Late-Payment Terms (Optional)
                  </label>
                  <input
                    type="text"
                    value={lateFeeTerms}
                    onChange={(e) => setLateFeeTerms(e.target.value)}
                    placeholder="e.g., 3-day grace period, no fee"
                    className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                  Other Material Conditions (Optional)
                </label>
                <input
                  type="text"
                  value={otherMaterialTerms}
                  onChange={(e) => setOtherMaterialTerms(e.target.value)}
                  placeholder="Any early repayment or communication condition"
                  className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                />
              </div>

              {/* Live Calculation Preview */}
              <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3 text-xs flex flex-wrap gap-6">
                <span>
                  <strong>Total Interest:</strong> ₹
                  {previewSchedule.totalInterestInr.toLocaleString("en-IN")}
                </span>
                <span>
                  <strong>Total Repayable:</strong> ₹
                  {previewSchedule.totalRepayableInr.toLocaleString("en-IN")}
                </span>
                <span>
                  <strong>Instalments:</strong>{" "}
                  {previewSchedule.installmentCount} × ~₹
                  {previewSchedule.installmentAmountInr.toLocaleString("en-IN")}
                </span>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#1E7A46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#176037] disabled:opacity-60"
              >
                {busy ? "Creating..." : "Create Draft & Generate Schedule"}
              </button>
            </form>
          )}

          {/* Agreements Master-Detail */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 4 cols: Agreement List */}
            <div className="space-y-3 lg:col-span-4">
              {state.privateAgreements.length === 0 ? (
                <div className="rounded-xl border border-[#E4DCCB] bg-white p-6 text-sm text-[#525D6D]">
                  No agreements found for {state.activePersona.fullName}.
                </div>
              ) : (
                state.privateAgreements.map((ag) => {
                  const selected = selectedAgreement?.id === ag.id;
                  return (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => setSelectedId(ag.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? "border-[#0F2C59] bg-white"
                          : "border-[#E4DCCB] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase text-[#1E7A46]">
                          {ag.agreementType === "purchase_reimbursement"
                            ? "Purchase Reimbursement"
                            : "Private Loan"}
                        </span>
                        <span className="rounded border border-[#E4DCCB] bg-[#FAF6EE] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#0F2C59]">
                          {ag.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-[#0F2C59]">
                        {ag.title}
                      </p>
                      <p className="mt-1 text-xs text-[#525D6D]">
                        ₹{ag.currentVersion.principalInr.toLocaleString("en-IN")}{" "}
                        • {ag.borrowerName} ↔ {ag.lenderOrSponsorName}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right 8 cols: Agreement Detail */}
            <div className="space-y-5 lg:col-span-8">
              {selectedAgreement ? (
                <>
                  {/* Structured Terms & Dual Acceptance */}
                  <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4DCCB] pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-[#0F2C59]" />
                          <h3 className="text-lg font-bold text-[#0F2C59]">
                            {selectedAgreement.title}
                          </h3>
                        </div>
                        <p className="mt-0.5 text-xs text-[#525D6D]">
                          Version {selectedAgreement.currentVersion.versionNumber}{" "}
                          • {selectedAgreement.lenderOrSponsorName} (Lender /
                          Sponsor) &amp; {selectedAgreement.borrowerName}{" "}
                          (Borrower)
                        </p>
                      </div>
                      <ProvenanceBadge
                        provenance={selectedAgreement.provenance}
                      />
                    </div>

                    {/* ElevenLabs Voice Explanation Component */}
                    <AgreementVoicePlayer
                      agreement={selectedAgreement}
                      defaultLanguage={state.activePersona.preferredLanguage}
                    />

                    <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div className="rounded-lg bg-[#FAF6EE] p-3">
                        <dt className="text-[#525D6D]">Principal</dt>
                        <dd className="mt-1 text-sm font-bold text-[#0F2C59]">
                          ₹
                          {selectedAgreement.currentVersion.principalInr.toLocaleString(
                            "en-IN"
                          )}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#FAF6EE] p-3">
                        <dt className="text-[#525D6D]">Interest</dt>
                        <dd className="mt-1 text-sm font-bold text-[#0F2C59]">
                          {selectedAgreement.currentVersion.interestRatePct}% (
                          {selectedAgreement.currentVersion.interestType})
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#FAF6EE] p-3">
                        <dt className="text-[#525D6D]">Total Repayable</dt>
                        <dd className="mt-1 text-sm font-bold text-[#1E7A46]">
                          ₹
                          {selectedAgreement.currentVersion.totalRepayableInr.toLocaleString(
                            "en-IN"
                          )}
                        </dd>
                      </div>
                      <div className="rounded-lg bg-[#FAF6EE] p-3">
                        <dt className="text-[#525D6D]">Duration / Cycle</dt>
                        <dd className="mt-1 text-sm font-bold text-[#0F2C59]">
                          {selectedAgreement.currentVersion.durationMonths} mo (
                          {selectedAgreement.currentVersion.repaymentFrequency.replace(
                            "_",
                            " "
                          )}
                          )
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-2 text-xs text-[#1F2937]">
                      <p>
                        <strong>Late-Payment Terms:</strong>{" "}
                        {selectedAgreement.currentVersion.lateFeeTerms}
                      </p>
                      <p>
                        <strong>Borrower Obligations:</strong>{" "}
                        {selectedAgreement.currentVersion.borrowerObligations}
                      </p>
                      <p>
                        <strong>Lender / Sponsor Obligations:</strong>{" "}
                        {
                          selectedAgreement.currentVersion
                            .lenderOrSponsorObligations
                        }
                      </p>
                      <p>
                        <strong>Other Material Terms:</strong>{" "}
                        {selectedAgreement.currentVersion.otherMaterialTerms}
                      </p>
                    </div>

                    {/* Dual-Party Separate Acceptance */}
                    <div className="rounded-xl border border-[#E4DCCB] bg-[#FAF6EE] p-4 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F2C59]">
                        Independent Dual-Party Acceptance
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3">
                          <p className="font-semibold text-[#0F2C59]">
                            {selectedAgreement.lenderOrSponsorName} (Lender /
                            Sponsor)
                          </p>
                          <p className="mt-1 flex items-center gap-1.5">
                            {selectedAgreement.currentVersion
                              .lenderOrSponsorAcceptedAt ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-[#1E7A46]" />
                                <span className="text-[#1E7A46]">
                                  Accepted on{" "}
                                  {selectedAgreement.currentVersion.lenderOrSponsorAcceptedAt.slice(
                                    0,
                                    10
                                  )}
                                </span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-4 w-4 text-amber-700" />
                                <span className="text-amber-800">
                                  Pending Acceptance
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3">
                          <p className="font-semibold text-[#0F2C59]">
                            {selectedAgreement.borrowerName} (Borrower)
                          </p>
                          <p className="mt-1 flex items-center gap-1.5">
                            {selectedAgreement.currentVersion
                              .borrowerAcceptedAt ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-[#1E7A46]" />
                                <span className="text-[#1E7A46]">
                                  Accepted on{" "}
                                  {selectedAgreement.currentVersion.borrowerAcceptedAt.slice(
                                    0,
                                    10
                                  )}
                                </span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-4 w-4 text-amber-700" />
                                <span className="text-amber-800">
                                  Pending Acceptance
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      {((state.activePersona.id ===
                        selectedAgreement.lenderOrSponsorId &&
                        !selectedAgreement.currentVersion
                          .lenderOrSponsorAcceptedAt) ||
                        (state.activePersona.id ===
                          selectedAgreement.borrowerId &&
                          !selectedAgreement.currentVersion
                            .borrowerAcceptedAt)) && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleAccept(selectedAgreement.id)}
                          className="rounded-lg bg-[#1E7A46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176037]"
                        >
                          Accept Agreement Terms as{" "}
                          {state.activePersona.fullName}
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Repayment Schedule & Receipt Logging */}
                  <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
                    <div className="flex items-center gap-2 border-b border-[#E4DCCB] pb-3">
                      <Receipt className="h-4 w-4 text-[#1E7A46]" />
                      <h3 className="text-base font-semibold text-[#0F2C59]">
                        Repayment Schedule &amp; Reference Tracking
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {selectedAgreement.repayments.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#0F2C59]">
                                Instalment #{rep.installmentNumber}
                              </span>{" "}
                              <span className="text-[#525D6D]">
                                • Due {rep.dueDate}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0F2C59]">
                                ₹{rep.amountDueInr.toLocaleString("en-IN")}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                  rep.status === "paid"
                                    ? "bg-[#EAF5EE] text-[#1E7A46]"
                                    : "bg-white text-[#525D6D] border border-[#E4DCCB]"
                                }`}
                              >
                                {rep.status}
                              </span>
                            </div>
                          </div>

                          {rep.status === "paid" ? (
                            <p className="mt-1.5 text-[#1E7A46]">
                              Ref: <strong>{rep.paymentReference}</strong> —{" "}
                              {rep.receiptNote} (Recorded by {rep.recordedBy})
                            </p>
                          ) : selectedAgreement.status === "pending_acceptance" ? (
                            <p className="mt-1.5 text-[#525D6D]">
                              Awaiting dual-party acceptance before recording
                              repayments.
                            </p>
                          ) : (
                            <div className="mt-2.5 flex flex-wrap gap-2">
                              <input
                                type="text"
                                placeholder="Payment Ref (e.g. UPI-99812)"
                                value={paymentRefs[rep.id] ?? ""}
                                onChange={(e) =>
                                  setPaymentRefs((prev) => ({
                                    ...prev,
                                    [rep.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-[160px] rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Receipt note (optional)"
                                value={receiptNotes[rep.id] ?? ""}
                                onChange={(e) =>
                                  setReceiptNotes((prev) => ({
                                    ...prev,
                                    [rep.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-[150px] rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleRecordRepayment(
                                    selectedAgreement.id,
                                    rep.id
                                  )
                                }
                                className="rounded bg-[#0F2C59] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2042]"
                              >
                                Record Payment
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Neutral Dispute & Audit Trail */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <form
                      onSubmit={(e) =>
                        handleRaiseDispute(e, selectedAgreement.id)
                      }
                      className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3"
                    >
                      <div className="flex items-center gap-2 text-[#0F2C59]">
                        <AlertTriangle className="h-4 w-4" />
                        <h3 className="text-sm font-semibold">
                          Raise Structured Dispute
                        </h3>
                      </div>
                      <select
                        value={disputeCategory}
                        onChange={(e) => setDisputeCategory(e.target.value)}
                        className="w-full rounded-lg border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option>Payment Reference Mismatch</option>
                        <option>Schedule / Due Date Clarification</option>
                        <option>Terms Misunderstanding</option>
                        <option>Other Neutral Review</option>
                      </select>
                      <textarea
                        rows={3}
                        required
                        minLength={10}
                        value={disputeDesc}
                        onChange={(e) => setDisputeDesc(e.target.value)}
                        placeholder="Describe the discrepancy factually (minimum 10 characters)."
                        className="w-full rounded-lg border border-[#E4DCCB] p-2.5 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="w-full rounded-lg border border-[#0F2C59] px-3 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                      >
                        Log Dispute for Record
                      </button>

                      {state.disputes
                        .filter((d) => d.agreementId === selectedAgreement.id)
                        .map((d) => (
                          <div
                            key={d.id}
                            className="rounded border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900"
                          >
                            <p className="font-semibold">
                              {d.category} ({d.status})
                            </p>
                            <p className="mt-0.5">{d.description}</p>
                            <p className="mt-1 text-[11px]">
                              Logged by {d.raisedByName}
                            </p>
                          </div>
                        ))}
                    </form>

                    <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-[#0F2C59]">
                        Recent Agreement Audit History
                      </h3>
                      <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
                        {state.auditLogs.map((log) => (
                          <div
                            key={log.id}
                            className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-2.5"
                          >
                            <p className="font-semibold text-[#0F2C59]">
                              {log.action.replace(/_/g, " ")}
                            </p>
                            <p className="mt-0.5 text-[#1F2937]">
                              {log.summary}
                            </p>
                            <p className="mt-1 text-[10px] text-[#525D6D]">
                              {log.actorName} • {log.createdAt.slice(0, 10)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-sm text-[#525D6D]">
                  Select or draft an agreement to view full terms, dual
                  acceptance, and repayments.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function PrivateLendingPage() {
  return (
    <Suspense
      fallback={
        <AppShell
          title="Private Lending & Borrowing"
          subtitle="Loading private lending workspace..."
        >
          <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-sm text-[#525D6D]">
            Loading agreements...
          </div>
        </AppShell>
      }
    >
      <PrivateLendingContent />
    </Suspense>
  );
}
