"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type { UserPersona } from "@/types/munshi";

export default function EvaluatorPage() {
  const [personas, setPersonas] = useState<UserPersona[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setPersonas(data.personas ?? []);
      setActiveId(data.activePersona?.id ?? "");
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const switchEvaluatorPersona = async (personaId: string, label: string) => {
    setBusy(true);
    setStatusMsg(null);
    await fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personaId }),
    });
    window.dispatchEvent(new Event("munshi-session-updated"));
    await loadState();
    setStatusMsg(`Switched evaluator session to ${label}.`);
    setBusy(false);
  };

  const resetEvaluatorDataset = async () => {
    setBusy(true);
    setStatusMsg(null);
    await fetch("/api/state", { method: "DELETE" });
    window.dispatchEvent(new Event("munshi-session-updated"));
    await loadState();
    setStatusMsg("Evaluator dataset reset to initial clean state.");
    setBusy(false);
  };

  return (
    <AppShell
      title="Evaluator Walkthrough & Controlled Test Environment"
      subtitle="Isolated evaluator controls for reviewing Munshi Ji end-to-end without affecting the ordinary user interface."
    >
      {statusMsg && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-[#B8D4C2] bg-[#EAF5EE] p-3 text-sm text-[#1E7A46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E4DCCB] pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#0F2C59]" />
              <h2 className="text-base font-bold text-[#0F2C59]">
                Controlled Evaluator Accounts
              </h2>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={resetEvaluatorDataset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Dataset</span>
            </button>
          </div>

          <div className="space-y-3">
            {personas
              .filter((p) => p.isEvaluatorDemo)
              .map((p) => {
                const isActive = p.id === activeId;
                return (
                  <div
                    key={p.id}
                    className={`rounded-lg border p-4 ${
                      isActive
                        ? "border-[#0F2C59] bg-[#FAF6EE]"
                        : "border-[#E4DCCB] bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F2C59]">
                          {p.fullName}
                        </p>
                        <p className="text-xs text-[#525D6D]">{p.roleLabel}</p>
                      </div>
                      <button
                        type="button"
                        disabled={busy || isActive}
                        onClick={() =>
                          switchEvaluatorPersona(p.id, p.fullName)
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          isActive
                            ? "bg-[#1E7A46] text-white"
                            : "bg-[#0F2C59] text-white hover:bg-[#0A2042]"
                        }`}
                      >
                        {isActive ? "Active Session" : `Act as ${p.fullName}`}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>

        <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#E4DCCB] pb-3">
            <ShieldCheck className="h-5 w-5 text-[#1E7A46]" />
            <h2 className="text-base font-bold text-[#0F2C59]">
              Recommended Evaluator Walkthrough
            </h2>
          </div>

          <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-[#1F2937]">
            <li>
              <strong>Raju (No Credit History):</strong> Open{" "}
              <Link href="/credit-start" className="text-[#0F2C59] underline">
                CreditStart
              </Link>{" "}
              and{" "}
              <Link href="/kundali" className="text-[#0F2C59] underline">
                Credit Kundali
              </Link>{" "}
              — verify Raju has <strong>no invented CIBIL score</strong>.
            </li>
            <li>
              <strong>Raju&apos;s ₹50,000 Laptop Flow:</strong> On{" "}
              <Link
                href="/purchase-assistance"
                className="text-[#0F2C59] underline"
              >
                Purchase Assistance
              </Link>
              , inspect Raju&apos;s laptop request → switch here to{" "}
              <strong>Vikram Mehta</strong> → Accept to generate the sponsorship
              agreement.
            </li>
            <li>
              <strong>Dual Review &amp; Voice Understanding:</strong> Open{" "}
              <Link href="/private-lending" className="text-[#0F2C59] underline">
                Private Agreement Tracker
              </Link>
              , test multilingual explanation (EN / HI / MR / TE / BN), accept
              from both Vikram and Raju separately, then record the purchase and
              track repayments.
            </li>
            <li>
              <strong>Ananya (Existing Credit Profile):</strong> Switch to{" "}
              <strong>Ananya Verma</strong> to test consent-gated{" "}
              <Link
                href="/cibil-improvement"
                className="text-[#0F2C59] underline"
              >
                CIBIL Improvement
              </Link>{" "}
              (650 sample report or PDF/JSON/TXT upload) and her separate
              ₹12,000 (6% simple, 6 months) agreement with Vikram.
            </li>
          </ol>

          <Link
            href="/kundali"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A2042]"
          >
            <span>Go to Credit Kundali</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
