"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldAlert,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type {
  PrivateAgreement,
  PurchaseRequest,
  UserPersona,
} from "@/types/munshi";

interface StateResponse {
  activePersona: UserPersona;
  knownContacts: UserPersona[];
  purchaseRequests: PurchaseRequest[];
  privateAgreements: PrivateAgreement[];
}

export default function PurchaseAssistancePage() {
  const [state, setState] = useState<StateResponse | null>(null);
  const [sponsorId, setSponsorId] = useState("");
  const [itemName, setItemName] = useState("");
  const [merchant, setMerchant] = useState("");
  const [amountInr, setAmountInr] = useState("25000");
  const [tenureMonths, setTenureMonths] = useState("6");
  const [proposedNote, setProposedNote] = useState("");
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
      if (other && (!sponsorId || sponsorId === data.activePersona.id)) {
        setSponsorId(other.id);
      }
    }
  }, [sponsorId]);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const amountNum = Number(amountInr);
    const tenureNum = Number(tenureMonths);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("Enter a valid positive purchase amount.");
      return;
    }
    if (!Number.isInteger(tenureNum) || tenureNum < 1 || tenureNum > 36) {
      setError("Reimbursement duration must be between 1 and 36 months.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/purchase-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          sponsorId,
          itemName,
          merchant,
          amountInr: amountNum,
          proposedTenureMonths: tenureNum,
          proposedNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create request.");
      setItemName("");
      setMerchant("");
      setProposedNote("");
      setMessage(
        "Purchase assistance request submitted. Your designated sponsor can now review and accept or decline."
      );
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request creation failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSponsorAction = async (
    requestId: string,
    action: "accept" | "reject" | "confirm_simulated_purchase"
  ) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/purchase-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, requestId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");

      if (action === "accept") {
        setMessage(
          "Request approved and sponsorship agreement prepared! Both parties must independently review and accept the agreement before recording the purchase."
        );
      } else if (action === "reject") {
        setMessage("Purchase request declined.");
      } else {
        setMessage(
          "Independent purchase recorded. Repayment schedule tracking is now active."
        );
      }
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Purchase Assistance"
      subtitle="Document trusted purchase sponsorships and reimbursement schedules without ever sharing card credentials."
    >
      {/* Strict Card Security Compliance Notice */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#D6C7A9] bg-[#F7F1E3] p-4 text-xs sm:text-sm text-[#1F2937]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
        <div>
          <p className="font-semibold text-[#0F2C59]">
            Sponsor Liability &amp; Zero Credential Rule
          </p>
          <p className="mt-1">
            Munshi Ji <strong>never</strong> collects card numbers, CVVs, PINs,
            or OTPs and does not process or pool sponsor funds. If approved, the
            sponsor independently makes the purchase using their own authorised
            payment method and remains responsible to their card issuer.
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
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 5 cols: Create Purchase Request */}
          <form
            onSubmit={handleCreateRequest}
            className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4 lg:col-span-5"
          >
            <div className="border-b border-[#E4DCCB] pb-3">
              <h2 className="text-base font-semibold text-[#0F2C59]">
                Submit Purchase Assistance Request
              </h2>
              <p className="text-xs text-[#525D6D]">
                Signed in as <strong>{state.activePersona.fullName}</strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                Known Trusted Sponsor
              </label>
              <select
                value={sponsorId}
                onChange={(e) => setSponsorId(e.target.value)}
                className="w-full rounded-lg border border-[#E4DCCB] bg-white px-3 py-2 text-sm text-[#1F2937]"
              >
                {state.knownContacts
                  .filter((p) => p.id !== state.activePersona.id)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.email})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                Item Name
              </label>
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Study Laptop (16GB RAM)"
                className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                Merchant / Store
              </label>
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="e.g., Authorized Electronics Store"
                className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min={100}
                  max={1000000}
                  required
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                  Reimburse Over (Months)
                </label>
                <input
                  type="number"
                  min={1}
                  max={36}
                  required
                  value={tenureMonths}
                  onChange={(e) => setTenureMonths(e.target.value)}
                  className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F2C59] mb-1">
                Proposed Reimbursement Plan
              </label>
              <textarea
                rows={3}
                value={proposedNote}
                onChange={(e) => setProposedNote(e.target.value)}
                placeholder="Describe purpose and proposed monthly reimbursement schedule."
                className="w-full rounded-lg border border-[#E4DCCB] px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#0F2C59] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2042] disabled:opacity-60"
            >
              {busy ? "Submitting..." : "Submit Purchase Request"}
            </button>
          </form>

          {/* Right 7 cols: Active Requests & Sponsor Actions */}
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-base font-semibold text-[#0F2C59]">
              Purchase Assistance Requests ({state.activePersona.fullName})
            </h2>

            {state.purchaseRequests.length === 0 ? (
              <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-center text-sm text-[#525D6D]">
                No purchase assistance requests found for your account. Submit a
                request on the left to coordinate with a trusted sponsor.
              </div>
            ) : (
              state.purchaseRequests.map((pr) => {
                const isSponsor = state.activePersona.id === pr.sponsorId;
                const monthlyEstimate = Math.round(
                  pr.amountInr / pr.proposedTenureMonths
                );
                const linkedAgreement = state.privateAgreements.find(
                  (a) => a.id === pr.agreementId
                );
                const agreementAcceptedByBoth =
                  linkedAgreement && linkedAgreement.status === "active";

                return (
                  <article
                    key={pr.id}
                    className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                      <div className="flex items-start gap-2.5">
                        <ShoppingBag className="mt-0.5 h-5 w-5 shrink-0 text-[#1E7A46]" />
                        <div>
                          <h3 className="text-base font-semibold text-[#0F2C59]">
                            {pr.itemName}
                          </h3>
                          <p className="text-xs text-[#525D6D]">
                            Merchant: {pr.merchant}
                          </p>
                        </div>
                      </div>
                      <span className="rounded-md border border-[#E4DCCB] bg-[#FAF6EE] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#0F2C59]">
                        {pr.status === "pending"
                          ? "Planned Request"
                          : pr.status === "accepted"
                            ? "Sponsor Approved"
                            : pr.status === "simulated_purchased"
                              ? "Purchase Recorded"
                              : pr.status}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                      <div>
                        <dt className="text-[#525D6D]">Amount</dt>
                        <dd className="mt-0.5 font-bold text-[#0F2C59]">
                          ₹{pr.amountInr.toLocaleString("en-IN")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#525D6D]">Proposed Plan</dt>
                        <dd className="mt-0.5 font-semibold text-[#1F2937]">
                          {pr.proposedTenureMonths} mo (~₹
                          {monthlyEstimate.toLocaleString("en-IN")}/mo)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#525D6D]">Requester</dt>
                        <dd className="mt-0.5 font-semibold text-[#1F2937]">
                          {pr.requesterName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#525D6D]">Sponsor</dt>
                        <dd className="mt-0.5 font-semibold text-[#1F2937]">
                          {pr.sponsorName}
                        </dd>
                      </div>
                    </dl>

                    {pr.proposedNote && (
                      <p className="rounded-lg bg-[#FAF6EE] p-3 text-xs text-[#1F2937]">
                        <strong>Proposal:</strong> {pr.proposedNote}
                      </p>
                    )}

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DCCB] pt-3">
                      {pr.status === "pending" && isSponsor && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSponsorAction(pr.id, "accept")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E7A46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#176037]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Accept &amp; Prepare Agreement</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSponsorAction(pr.id, "reject")}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </button>
                        </div>
                      )}

                      {pr.status === "pending" && !isSponsor && (
                        <p className="text-xs text-[#525D6D]">
                          Awaiting review from{" "}
                          <strong>{pr.sponsorName}</strong> via their separate
                          account.
                        </p>
                      )}

                      {pr.status === "accepted" && pr.agreementId && (
                        <div className="flex w-full flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-[#1F2937]">
                            {agreementAcceptedByBoth ? (
                              <span className="font-semibold text-[#1E7A46]">
                                Both parties accepted the sponsorship agreement.
                              </span>
                            ) : (
                              <span>
                                Sponsorship agreement prepared—both parties must
                                review and accept it independently.
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/private-lending?agreementId=${pr.agreementId}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F2C59] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                            >
                              <span>Review / Accept Agreement</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>

                            {isSponsor && agreementAcceptedByBoth && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleSponsorAction(
                                    pr.id,
                                    "confirm_simulated_purchase"
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2042]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Record Independent Purchase</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {pr.status === "simulated_purchased" && pr.agreementId && (
                        <div className="flex w-full flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E7A46]">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                              Independent purchase recorded by{" "}
                              {pr.sponsorName}. Reimbursement schedule active.
                            </span>
                          </span>
                          <Link
                            href={`/private-lending?agreementId=${pr.agreementId}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A2042]"
                          >
                            <span>Track Repayments</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
