"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  History,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { AgreementVoicePlayer } from "@/components/voice/AgreementVoicePlayer";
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
  knownContacts: UserPersona[];
  privateAgreements: PrivateAgreement[];
  disputes: DisputeRecord[];
  auditLogs: AuditLogEntry[];
}

function PrivateAgreementTrackerContent() {
  const searchParams = useSearchParams();
  const initialAgreementId = searchParams.get("agreementId");

  const [state, setState] = useState<StateResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialAgreementId
  );

  // "Record an Existing Agreement" gate state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [outsideAgreed, setOutsideAgreed] = useState<
    "unanswered" | "yes" | "no"
  >("unanswered");

  // Create form state
  const [title, setTitle] = useState("");
  const [counterpartyId, setCounterpartyId] = useState("");
  const [counterpartyContact, setCounterpartyContact] = useState("");
  const [creatorRole, setCreatorRole] = useState<"lender" | "borrower">(
    "borrower"
  );
  const [principalInr, setPrincipalInr] = useState("12000");
  const [interestRatePct, setInterestRatePct] = useState("6");
  const [interestType, setInterestType] = useState<InterestType>("simple");
  const [durationMonths, setDurationMonths] = useState("6");
  const [repaymentFrequency, setRepaymentFrequency] =
    useState<RepaymentFrequency>("monthly");
  const [lawfulChargesNote, setLawfulChargesNote] = useState("");
  const [paymentArrangement, setPaymentArrangement] = useState("");
  const [lateFeeTerms, setLateFeeTerms] = useState("");
  const [otherMaterialTerms, setOtherMaterialTerms] = useState("");

  // Revision / edit mode state
  const [showReviseForm, setShowReviseForm] = useState(false);
  const [revPrincipal, setRevPrincipal] = useState("");
  const [revRate, setRevRate] = useState("");
  const [revType, setRevType] = useState<InterestType>("simple");
  const [revDuration, setRevDuration] = useState("");
  const [revFreq, setRevFreq] = useState<RepaymentFrequency>("monthly");
  const [revLateTerms, setRevLateTerms] = useState("");
  const [revOtherTerms, setRevOtherTerms] = useState("");

  // Version history drawer
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  // Repayment recording state
  const [paymentRefs, setPaymentRefs] = useState<Record<string, string>>({});
  const [receiptNotes, setReceiptNotes] = useState<Record<string, string>>({});

  // Dispute form + response state
  const [disputeCategory, setDisputeCategory] = useState(
    "Payment Reference Mismatch"
  );
  const [disputeDesc, setDisputeDesc] = useState("");
  const [disputeEvidence, setDisputeEvidence] = useState("");
  const [disputeResponses, setDisputeResponses] = useState<
    Record<string, string>
  >({});

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as StateResponse;
      setState(data);
      const other = data.knownContacts.find(
        (p) => p.id !== data.activePersona.id
      );
      if (other && (!counterpartyId || counterpartyId === data.activePersona.id)) {
        setCounterpartyId(other.id);
        setCounterpartyContact(other.email);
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
          outsideAgreedConfirmed: true,
          title,
          counterpartyId,
          counterpartyContact,
          creatorRole,
          principalInr: Number(principalInr),
          interestRatePct: Number(interestRatePct),
          interestType,
          durationMonths: Number(durationMonths),
          repaymentFrequency,
          lawfulChargesNote,
          paymentArrangement,
          lateFeeTerms,
          otherMaterialTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record agreement.");
      setSelectedId(data.agreement.id);
      setShowCreateForm(false);
      setOutsideAgreed("unanswered");
      setTitle("");
      setLawfulChargesNote("");
      setPaymentArrangement("");
      setLateFeeTerms("");
      setOtherMaterialTerms("");
      setMessage(
        "Agreement recorded (v1). Both parties must review and independently accept from their separate accounts."
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const openReviseForm = (ag: PrivateAgreement) => {
    const v = ag.currentVersion;
    setRevPrincipal(String(v.principalInr));
    setRevRate(String(v.interestRatePct));
    setRevType(v.interestType);
    setRevDuration(String(v.durationMonths));
    setRevFreq(v.repaymentFrequency);
    setRevLateTerms(v.lateFeeTerms);
    setRevOtherTerms(v.otherMaterialTerms);
    setShowReviseForm(true);
  };

  const handleReviseAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgreement) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/agreements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agreementId: selectedAgreement.id,
          principalInr: Number(revPrincipal),
          interestRatePct: Number(revRate),
          interestType: revType,
          durationMonths: Number(revDuration),
          repaymentFrequency: revFreq,
          lateFeeTerms: revLateTerms,
          otherMaterialTerms: revOtherTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Revision failed.");
      setShowReviseForm(false);
      setMessage(
        `Updated to Version ${data.agreement.currentVersion.versionNumber}. All previous acceptances were invalidated so both parties must re-accept.`
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revision failed.");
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
          ? "Dual acceptance complete! This agreement version is now active."
          : "Your independent acceptance has been recorded. Waiting for the counterparty."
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
      setMessage(
        "Self-reported payment logged. The counterparty can now acknowledge receipt."
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record payment.");
    } finally {
      setBusy(false);
    }
  };

  const handleAcknowledgeRepayment = async (
    agreementId: string,
    installmentId: string
  ) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/agreements/${agreementId}/repayments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ installmentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Acknowledgement failed.");
      setMessage("Payment receipt acknowledged by counterparty.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Acknowledgement failed.");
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
          evidenceNote: disputeEvidence,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit dispute.");
      setDisputeDesc("");
      setDisputeEvidence("");
      setMessage("Structured grievance logged for respectful review.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dispute submission failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleRespondDispute = async (
    agreementId: string,
    disputeId: string,
    nextStatus: "under_review" | "resolved"
  ) => {
    const resp = (disputeResponses[disputeId] || "").trim();
    if (resp.length < 5) {
      setError("Please enter a factual response (at least 5 characters).");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/agreements/${agreementId}/disputes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disputeId,
          response: resp,
          status: nextStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update dispute.");
      setMessage(`Dispute updated (${nextStatus.replace("_", " ")}).`);
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Private Agreement Tracker"
      subtitle="Document, understand, and track independently arranged private financial commitments between people who already know each other."
    >
      {/* Operating Boundary Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#E4DCCB] bg-white p-4 text-xs text-[#1F2937]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
        <div>
          <p>
            <strong className="text-[#0F2C59]">
              Documentation &amp; Record-Keeping Only:
            </strong>{" "}
            Munshi Ji does not match strangers, source loans, pool capital, or
            disburse funds, and is not an RBI-licensed NBFC-P2P or credit
            bureau. Private records do not automatically appear as official
            CIBIL history.
          </p>
        </div>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0F2C59]">
                Your Agreements ({state.activePersona.fullName})
              </h2>
              <p className="text-xs text-[#525D6D]">
                Need to sign in as the other party to review and accept?{" "}
                <Link href="/account" className="font-semibold text-[#0F2C59] underline">
                  Switch / Sign In via Account
                </Link>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm((p) => !p);
                setOutsideAgreed("unanswered");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2042]"
            >
              <Plus className="h-4 w-4" />
              <span>
                {showCreateForm
                  ? "Close Form"
                  : "Record an Existing Agreement"}
              </span>
            </button>
          </div>

          {/* Record an Existing Agreement — Mandatory Gate Question */}
          {showCreateForm && (
            <div className="rounded-xl border border-[#0F2C59]/30 bg-white p-5 space-y-5">
              <div className="border-b border-[#E4DCCB] pb-3">
                <h3 className="text-base font-bold text-[#0F2C59]">
                  Record an Existing Agreement
                </h3>
                <p className="mt-1 text-xs text-[#525D6D]">
                  Before documenting terms, confirm how this arrangement was
                  formed.
                </p>
              </div>

              <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4 space-y-3">
                <p className="text-sm font-semibold text-[#0F2C59]">
                  Have both parties already independently agreed to this
                  financial arrangement outside Munshi Ji?
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setOutsideAgreed("yes")}
                    className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                      outsideAgreed === "yes"
                        ? "border-[#1E7A46] bg-[#1E7A46] text-white"
                        : "border-[#E4DCCB] bg-white text-[#1F2937] hover:bg-[#F3EDE0]"
                    }`}
                  >
                    Yes, we already agreed privately outside Munshi Ji
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutsideAgreed("no")}
                    className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                      outsideAgreed === "no"
                        ? "border-red-700 bg-red-700 text-white"
                        : "border-[#E4DCCB] bg-white text-[#1F2937] hover:bg-[#F3EDE0]"
                    }`}
                  >
                    No, I am looking for a lender or borrower
                  </button>
                </div>
              </div>

              {outsideAgreed === "no" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-2">
                  <p className="font-semibold">
                    Munshi Ji Does Not Arrange Loans or Match Counterparties
                  </p>
                  <p>
                    To stay compliant and protect users, Munshi Ji never finds
                    lenders for borrowers or matches strangers. It strictly
                    documents existing private agreements between people who
                    already know each other.
                  </p>
                  <Link
                    href="/about"
                    className="inline-block font-semibold text-[#0F2C59] underline"
                  >
                    Learn how Munshi Ji documentation works
                  </Link>
                </div>
              )}

              {outsideAgreed === "yes" && (
                <form onSubmit={handleCreateAgreement} className="space-y-4">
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
                        placeholder="e.g., Medical Bridge Support Record"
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
                          setCreatorRole(
                            e.target.value as "lender" | "borrower"
                          )
                        }
                        className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                      >
                        <option value="borrower">I am the Borrower</option>
                        <option value="lender">I am the Lender</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                        Other Party Account
                      </label>
                      <select
                        value={counterpartyId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setCounterpartyId(id);
                          const found = state.knownContacts.find(
                            (c) => c.id === id
                          );
                          if (found) setCounterpartyContact(found.email);
                        }}
                        className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm"
                      >
                        {state.knownContacts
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
                        Other Party Contact / Email
                      </label>
                      <input
                        type="text"
                        required
                        value={counterpartyContact}
                        onChange={(e) => setCounterpartyContact(e.target.value)}
                        className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                      />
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
                        Interest Method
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
                        <option value="biweekly">
                          Bi-Weekly (Every 14 Days)
                        </option>
                        <option value="one_time">One-Time at Maturity</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                        Payment Arrangement (e.g., UPI / Bank Transfer)
                      </label>
                      <input
                        type="text"
                        value={paymentArrangement}
                        onChange={(e) => setPaymentArrangement(e.target.value)}
                        placeholder="Direct UPI / NEFT transfer"
                        className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                        Agreed Lawful Charges (If Any)
                      </label>
                      <input
                        type="text"
                        value={lawfulChargesNote}
                        onChange={(e) => setLawfulChargesNote(e.target.value)}
                        placeholder="Leave blank if none"
                        className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                        Late-Payment Terms (Optional)
                      </label>
                      <input
                        type="text"
                        value={lateFeeTerms}
                        onChange={(e) => setLateFeeTerms(e.target.value)}
                        placeholder="Leave blank if no late fee applies"
                        className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                        Other Material Conditions (Optional)
                      </label>
                      <input
                        type="text"
                        value={otherMaterialTerms}
                        onChange={(e) => setOtherMaterialTerms(e.target.value)}
                        placeholder="Any early repayment or notice preference"
                        className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* Live Calculation Preview */}
                  <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3.5 text-xs space-y-1">
                    <div className="flex flex-wrap gap-6">
                      <span>
                        <strong>Calculated Interest:</strong> ₹
                        {previewSchedule.totalInterestInr.toLocaleString(
                          "en-IN"
                        )}
                      </span>
                      <span>
                        <strong>Total Repayment:</strong> ₹
                        {previewSchedule.totalRepayableInr.toLocaleString(
                          "en-IN"
                        )}
                      </span>
                      <span>
                        <strong>Schedule:</strong>{" "}
                        {previewSchedule.installmentCount} instalment(s) of ~₹
                        {previewSchedule.installmentAmountInr.toLocaleString(
                          "en-IN"
                        )}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#525D6D]">
                      Assumption:{" "}
                      {interestType === "simple"
                        ? "Simple annual interest = Principal × Rate% × (Months / 12)."
                        : "Monthly compound interest = Principal × (1 + Rate%/12)^Months."}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-[#1E7A46] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#176037] disabled:opacity-60"
                  >
                    {busy ? "Saving..." : "Prepare Agreement Draft (v1)"}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Agreements Master-Detail */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 4 cols: Agreement List */}
            <div className="space-y-3 lg:col-span-4">
              {state.privateAgreements.length === 0 ? (
                <div className="rounded-xl border border-[#E4DCCB] bg-white p-6 text-sm text-[#525D6D]">
                  No recorded agreements yet for {state.activePersona.fullName}.
                  Use <strong>Record an Existing Agreement</strong> above to
                  document terms agreed privately.
                </div>
              ) : (
                state.privateAgreements.map((ag) => {
                  const selected = selectedAgreement?.id === ag.id;
                  return (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(ag.id);
                        setShowReviseForm(false);
                        setShowVersionHistory(false);
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? "border-[#0F2C59] bg-white"
                          : "border-[#E4DCCB] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase text-[#1E7A46]">
                          {ag.agreementType === "purchase_reimbursement"
                            ? "Purchase Sponsorship"
                            : "Private Agreement"}{" "}
                          • v{ag.currentVersion.versionNumber}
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
                  {/* Structured Agreement Document & Dual Acceptance */}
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
                          Agreement ID: <code>{selectedAgreement.id}</code> •
                          Version {selectedAgreement.currentVersion.versionNumber}
                        </p>
                        <p className="mt-0.5 text-xs text-[#525D6D]">
                          Provider/Sponsor:{" "}
                          <strong>
                            {selectedAgreement.lenderOrSponsorName}
                          </strong>{" "}
                          ({selectedAgreement.lenderOrSponsorContact}) •
                          Recipient/Borrower:{" "}
                          <strong>{selectedAgreement.borrowerName}</strong> (
                          {selectedAgreement.borrowerContact})
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setShowVersionHistory((prev) => !prev)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                        >
                          <History className="h-3.5 w-3.5" />
                          <span>
                            History ({selectedAgreement.versionHistory.length})
                          </span>
                        </button>

                        {!selectedAgreement.repayments.some(
                          (r) => r.status === "paid"
                        ) && (
                          <button
                            type="button"
                            onClick={() => openReviseForm(selectedAgreement)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-2.5 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit / Revise</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Print / PDF</span>
                        </button>
                      </div>
                    </div>

                    {showVersionHistory && (
                      <div className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3.5 space-y-2 text-xs">
                        <p className="font-bold text-[#0F2C59]">
                          Version History
                        </p>
                        {selectedAgreement.versionHistory.map((ver) => (
                          <div
                            key={ver.id}
                            className="rounded border border-[#E4DCCB] bg-white p-2.5"
                          >
                            <p className="font-semibold text-[#0F2C59]">
                              Version {ver.versionNumber} • ₹
                              {ver.principalInr.toLocaleString("en-IN")} at{" "}
                              {ver.interestRatePct}% ({ver.interestType}) •
                              Total ₹
                              {ver.totalRepayableInr.toLocaleString("en-IN")}
                            </p>
                            <p className="text-[#525D6D]">
                              Provider accepted:{" "}
                              {ver.lenderOrSponsorAcceptedAt
                                ? ver.lenderOrSponsorAcceptedAt.slice(0, 10)
                                : "No"}{" "}
                              | Borrower accepted:{" "}
                              {ver.borrowerAcceptedAt
                                ? ver.borrowerAcceptedAt.slice(0, 10)
                                : "No"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {showReviseForm && (
                      <form
                        onSubmit={handleReviseAgreement}
                        className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-xs"
                      >
                        <p className="font-bold text-amber-950">
                          Propose New Version (v
                          {selectedAgreement.currentVersion.versionNumber + 1})
                          — Previous acceptances will be invalidated.
                        </p>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
                            type="number"
                            min={100}
                            required
                            value={revPrincipal}
                            onChange={(e) => setRevPrincipal(e.target.value)}
                            placeholder="Principal ₹"
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          />
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            required
                            value={revRate}
                            onChange={(e) => setRevRate(e.target.value)}
                            placeholder="Rate %"
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          />
                          <select
                            value={revType}
                            onChange={(e) =>
                              setRevType(e.target.value as InterestType)
                            }
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          >
                            <option value="simple">Simple</option>
                            <option value="compound">Compound</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            required
                            value={revDuration}
                            onChange={(e) => setRevDuration(e.target.value)}
                            placeholder="Months"
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          />
                          <select
                            value={revFreq}
                            onChange={(e) =>
                              setRevFreq(e.target.value as RepaymentFrequency)
                            }
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          >
                            <option value="monthly">Monthly</option>
                            <option value="biweekly">Bi-Weekly</option>
                            <option value="one_time">One-Time</option>
                          </select>
                          <input
                            type="text"
                            value={revLateTerms}
                            onChange={(e) => setRevLateTerms(e.target.value)}
                            placeholder="Late terms"
                            className="rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                          />
                        </div>
                        <input
                          type="text"
                          value={revOtherTerms}
                          onChange={(e) => setRevOtherTerms(e.target.value)}
                          placeholder="Other material terms"
                          className="w-full rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={busy}
                            className="rounded bg-[#0F2C59] px-3 py-1.5 font-semibold text-white"
                          >
                            Save Version{" "}
                            {selectedAgreement.currentVersion.versionNumber + 1}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowReviseForm(false)}
                            className="rounded border border-[#E4DCCB] bg-white px-3 py-1.5 font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}

                    {/* 5-Language ElevenLabs Voice Understanding Component */}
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
                        <dt className="text-[#525D6D]">Total Repayment</dt>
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

                    {/* Mandatory Structured Clauses */}
                    <div className="space-y-2.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4 text-xs text-[#1F2937]">
                      <p>
                        <strong>Calculation Assumptions:</strong>{" "}
                        {
                          selectedAgreement.currentVersion
                            .calculationAssumptions
                        }
                      </p>
                      <p>
                        <strong>Payment Arrangement:</strong>{" "}
                        {selectedAgreement.currentVersion.paymentArrangement}
                      </p>
                      <p>
                        <strong>Lawful Charges:</strong>{" "}
                        {selectedAgreement.currentVersion.lawfulChargesNote}
                      </p>
                      <p>
                        <strong>Late-Payment &amp; Default Provisions:</strong>{" "}
                        {selectedAgreement.currentVersion.lateFeeTerms}{" "}
                        {selectedAgreement.currentVersion.defaultProvisions}
                      </p>
                      <div className="rounded border border-[#E4DCCB] bg-white p-3">
                        <p className="font-semibold text-[#0F2C59]">
                          Lender / Provider No-Harassment Commitment:
                        </p>
                        <p className="mt-1">
                          {
                            selectedAgreement.currentVersion
                              .lenderOrSponsorObligations
                          }
                        </p>
                      </div>
                      <div className="rounded border border-[#E4DCCB] bg-white p-3">
                        <p className="font-semibold text-[#0F2C59]">
                          Borrower / Recipient Commitment &amp; Emergency
                          Communication:
                        </p>
                        <p className="mt-1">
                          {selectedAgreement.currentVersion.borrowerObligations}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#525D6D]">
                        <strong>Other Material Terms:</strong>{" "}
                        {selectedAgreement.currentVersion.otherMaterialTerms}
                      </p>
                    </div>

                    {/* Dual-Party Separate Acceptance */}
                    <div className="rounded-xl border border-[#E4DCCB] bg-[#FAF6EE] p-4 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-[#0F2C59]">
                        Independent Two-Party Acceptance (Version{" "}
                        {selectedAgreement.currentVersion.versionNumber})
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3">
                          <p className="font-semibold text-[#0F2C59]">
                            {selectedAgreement.lenderOrSponsorName} (Provider /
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
                            {selectedAgreement.borrowerName} (Recipient /
                            Borrower)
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
                          Accept Version{" "}
                          {selectedAgreement.currentVersion.versionNumber} as{" "}
                          {state.activePersona.fullName}
                        </button>
                      )}
                      <p className="text-[11px] text-[#525D6D]">
                        Note: Digital acceptance records consent timestamps in
                        Munshi Ji; it does not substitute formal legal review or
                        applicable stamp duty.
                      </p>
                    </div>
                  </section>

                  {/* Repayment Schedule & Distinction (Self-Reported vs Acknowledged) */}
                  <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                      <div className="flex items-center gap-2">
                        <Receipt className="h-4 w-4 text-[#1E7A46]" />
                        <h3 className="text-base font-semibold text-[#0F2C59]">
                          Repayment Schedule &amp; Verification Status
                        </h3>
                      </div>
                      <span className="text-xs text-[#525D6D]">
                        Outstanding: ₹
                        {selectedAgreement.repayments
                          .filter((r) => r.status !== "paid")
                          .reduce((s, r) => s + r.amountDueInr, 0)
                          .toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {selectedAgreement.repayments.map((rep) => {
                        const canAcknowledge =
                          rep.status === "paid" &&
                          rep.verificationStatus === "self_reported" &&
                          rep.recordedBy !== state.activePersona.fullName;

                        return (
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
                                    rep.verificationStatus === "acknowledged"
                                      ? "bg-[#EAF5EE] text-[#1E7A46]"
                                      : rep.verificationStatus ===
                                          "self_reported"
                                        ? "bg-amber-100 text-amber-900"
                                        : "bg-white text-[#525D6D] border border-[#E4DCCB]"
                                  }`}
                                >
                                  {rep.verificationStatus === "acknowledged"
                                    ? "Acknowledged by Counterparty"
                                    : rep.verificationStatus === "self_reported"
                                      ? "Self-Reported (Awaiting Ack)"
                                      : rep.status}
                                </span>
                              </div>
                            </div>

                            {rep.status === "paid" ? (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[#1F2937]">
                                  Ref: <strong>{rep.paymentReference}</strong> —{" "}
                                  {rep.receiptNote} (Reported by{" "}
                                  {rep.recordedBy}
                                  {rep.acknowledgedBy
                                    ? `; Acknowledged by ${rep.acknowledgedBy}`
                                    : ""}
                                  )
                                </p>
                                {canAcknowledge && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleAcknowledgeRepayment(
                                        selectedAgreement.id,
                                        rep.id
                                      )
                                    }
                                    className="rounded bg-[#1E7A46] px-3 py-1 text-xs font-semibold text-white hover:bg-[#176037]"
                                  >
                                    Acknowledge Receipt
                                  </button>
                                )}
                              </div>
                            ) : selectedAgreement.status ===
                              "pending_acceptance" ? (
                              <p className="mt-1.5 text-[#525D6D]">
                                Both parties must accept the current version
                                before recording payments.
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
                                  className="flex-1 min-w-[150px] rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs"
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
                                  className="flex-1 min-w-[140px] rounded border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs"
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
                                  Record Self-Reported Payment
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Grievance / Dispute & Audit Trail */}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
                      <form
                        onSubmit={(e) =>
                          handleRaiseDispute(e, selectedAgreement.id)
                        }
                        className="space-y-3"
                      >
                        <div className="flex items-center gap-2 text-[#0F2C59]">
                          <AlertTriangle className="h-4 w-4" />
                          <h3 className="text-sm font-semibold">
                            Grievance &amp; Dispute Resolution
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
                          <option>Hardship / Reschedule Request</option>
                        </select>
                        <textarea
                          rows={2}
                          required
                          minLength={10}
                          value={disputeDesc}
                          onChange={(e) => setDisputeDesc(e.target.value)}
                          placeholder="Describe the issue factually (minimum 10 characters)."
                          className="w-full rounded-lg border border-[#E4DCCB] p-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={disputeEvidence}
                          onChange={(e) => setDisputeEvidence(e.target.value)}
                          placeholder="Supporting receipt ref or note (optional)"
                          className="w-full rounded-lg border border-[#E4DCCB] px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full rounded-lg border border-[#0F2C59] px-3 py-2 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                        >
                          Submit Grievance Record
                        </button>
                      </form>

                      {state.disputes
                        .filter((d) => d.agreementId === selectedAgreement.id)
                        .map((d) => (
                          <div
                            key={d.id}
                            className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold">
                                {d.category}
                              </span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                                {d.status.replace("_", " ")}
                              </span>
                            </div>
                            <p>{d.description}</p>
                            {d.evidenceNote && (
                              <p className="text-[11px] text-[#525D6D]">
                                Supporting ref: {d.evidenceNote}
                              </p>
                            )}
                            {d.counterpartyResponse && (
                              <div className="rounded bg-white p-2 text-[#1F2937]">
                                <strong>{d.respondedByName}:</strong>{" "}
                                {d.counterpartyResponse}
                              </div>
                            )}
                            {d.status !== "resolved" && (
                              <div className="space-y-1.5 pt-1">
                                <input
                                  type="text"
                                  placeholder="Post response or resolution note..."
                                  value={disputeResponses[d.id] ?? ""}
                                  onChange={(e) =>
                                    setDisputeResponses((prev) => ({
                                      ...prev,
                                      [d.id]: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded border border-[#E4DCCB] bg-white px-2 py-1 text-xs"
                                />
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleRespondDispute(
                                        selectedAgreement.id,
                                        d.id,
                                        "under_review"
                                      )
                                    }
                                    className="rounded border border-[#0F2C59] bg-white px-2 py-1 text-[11px] font-semibold text-[#0F2C59]"
                                  >
                                    Respond
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      handleRespondDispute(
                                        selectedAgreement.id,
                                        d.id,
                                        "resolved"
                                      )
                                    }
                                    className="rounded bg-[#1E7A46] px-2 py-1 text-[11px] font-semibold text-white"
                                  >
                                    Mark Resolved
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>

                    <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3">
                      <h3 className="text-sm font-semibold text-[#0F2C59]">
                        Agreement Audit History
                      </h3>
                      <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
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
                  Select an existing agreement or click{" "}
                  <strong>Record an Existing Agreement</strong> to document
                  terms privately agreed outside Munshi Ji.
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
          title="Private Agreement Tracker"
          subtitle="Loading Private Agreement Tracker..."
        >
          <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-sm text-[#525D6D]">
            Loading agreements...
          </div>
        </AppShell>
      }
    >
      <PrivateAgreementTrackerContent />
    </Suspense>
  );
}
