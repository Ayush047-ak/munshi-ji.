"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  FileUp,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PersonaSwitcherBar } from "@/components/ui/PersonaSwitcherBar";
import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";
import type {
  CreditProfile,
  CreditReportFinding,
  UserPersona,
} from "@/types/munshi";

interface CibilStateResponse {
  activePersona: UserPersona;
  personas: UserPersona[];
  creditProfile: CreditProfile;
  cibilAnalysis: {
    consentGranted: boolean;
    consentGrantedAt: string | null;
    lastAnalyzedSource: "sample_demo" | "user_entered" | null;
    lastFileName: string | null;
    findings: CreditReportFinding[];
    discrepancies: string[];
    paymentReminderEnabled: boolean;
  };
}

export default function CibilImprovementPage() {
  const [state, setState] = useState<CibilStateResponse | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadText, setUploadText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as CibilStateResponse;
      setState(data);
      setConsentChecked(data.cibilAnalysis.consentGranted);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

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

  const handleAnalyzeDemo = async () => {
    if (!consentChecked) {
      setError("Please tick explicit consent before analysing any credit report.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/cibil/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "analyze_demo", consentGranted: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed.");
      setMessage("Sample/Demo report analysed with your recorded consent.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error analysing demo report.");
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFileName(file.name);
    const text = await file.text();
    setUploadText(text.slice(0, 45000));
  };

  const handleAnalyzeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setError("Please tick explicit consent before processing your file.");
      return;
    }
    if (!uploadText.trim()) {
      setError(
        "Upload a .json/.txt/.csv report file or paste a credit summary first."
      );
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/cibil/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "analyze_upload",
          consentGranted: true,
          fileName: uploadFileName || "Pasted_Credit_Summary.txt",
          rawContent: uploadText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload analysis failed.");
      setMessage("Uploaded credit summary analysed and reflected in Credit Kundali.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to parse report.");
    } finally {
      setBusy(false);
    }
  };

  const toggleReminder = async () => {
    if (!state) return;
    const next = !state.cibilAnalysis.paymentReminderEnabled;
    await fetch("/api/cibil/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_reminder", enabled: next }),
    });
    await fetchState();
  };

  return (
    <AppShell
      title="CIBIL Improvement"
      subtitle="Consent-first report analysis, plain-English explanations, personalised action plan, and official bureau dispute guidance."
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
          {/* Left 5 cols: Consent + Demo / Upload Controls */}
          <div className="space-y-5 lg:col-span-5">
            <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
                <div>
                  <h2 className="text-base font-semibold text-[#0F2C59]">
                    1. Explicit Consent Gate
                  </h2>
                  <p className="mt-1 text-xs text-[#525D6D]">
                    Munshi Ji never reads or analyses credit report data without
                    your explicit consent. Your report is kept private and is
                    never exposed to other users.
                  </p>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-3 text-xs text-[#1F2937]">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1E7A46]"
                />
                <span>
                  I explicitly consent to Munshi Ji analysing my selected demo
                  or uploaded credit summary for educational guidance. I
                  understand Munshi Ji does not directly modify bureau scores or
                  guarantee score increases.
                </span>
              </label>

              <div className="border-t border-[#E4DCCB] pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-[#0F2C59]">
                    Option A — Analyse Sample / Demo Report
                  </h3>
                  <ProvenanceBadge provenance="sample_demo" />
                </div>
                <p className="text-xs text-[#525D6D] mb-3">
                  Uses the pre-loaded hackathon profile for{" "}
                  <strong>{state.activePersona.fullName}</strong> (Score:{" "}
                  {state.creditProfile.officialScore ?? "No Bureau File"}).
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAnalyzeDemo}
                  className="w-full rounded-lg bg-[#0F2C59] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2042] disabled:opacity-60"
                >
                  {busy ? "Analysing..." : "Consent & Analyse Demo Report"}
                </button>
              </div>
            </section>

            {/* Upload User Report */}
            <form
              onSubmit={handleAnalyzeUpload}
              className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0F2C59]">
                  Option B — Upload Your Own Report Summary
                </h3>
                <ProvenanceBadge provenance="user_entered" />
              </div>
              <p className="text-xs text-[#525D6D]">
                Upload a <code>.json</code>, <code>.csv</code>, or{" "}
                <code>.txt</code> summary, or paste key metrics below (e.g.{" "}
                <code>Score: 635, Utilisation: 62%, Missed Payments: 2</code>).
              </p>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#0F2C59]/40 bg-[#FAF6EE] px-4 py-3 text-xs font-medium text-[#0F2C59] hover:bg-[#F3EDE0]">
                <FileUp className="h-4 w-4" />
                <span>
                  {uploadFileName || "Choose .json / .csv / .txt file"}
                </span>
                <input
                  type="file"
                  accept=".json,.csv,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <textarea
                rows={4}
                value={uploadText}
                onChange={(e) => setUploadText(e.target.value)}
                placeholder="Or paste summary text, e.g.: CIBIL Score: 640, Utilisation: 54%, Missed Payments: 1, Dues: 18500, Discrepancy: Closed loan still marked active"
                className="w-full rounded-lg border border-[#E4DCCB] bg-white p-2.5 text-xs text-[#1F2937] focus:border-[#0F2C59] focus:outline-none"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-4 py-2.5 text-xs font-semibold text-[#1E7A46] hover:bg-[#dcf0e3] disabled:opacity-60"
              >
                Consent &amp; Analyse Uploaded Summary
              </button>
            </form>
          </div>

          {/* Right 7 cols: Findings, Action Plan, Reminders, Official Dispute Guide */}
          <div className="space-y-5 lg:col-span-7">
            <section className="rounded-xl border border-[#E4DCCB] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DCCB] pb-3">
                <div>
                  <h2 className="text-base font-semibold text-[#0F2C59]">
                    Diagnosis &amp; Action Plan
                  </h2>
                  <p className="text-xs text-[#525D6D]">
                    {state.cibilAnalysis.lastFileName
                      ? `Last analysed: ${state.cibilAnalysis.lastFileName}`
                      : "Grant consent and run an analysis on the left to see personalised findings."}
                  </p>
                </div>
                {state.cibilAnalysis.lastAnalyzedSource && (
                  <ProvenanceBadge
                    provenance={state.cibilAnalysis.lastAnalyzedSource}
                  />
                )}
              </div>

              {state.cibilAnalysis.findings.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#525D6D]">
                  No report analysed yet for{" "}
                  <strong>{state.activePersona.fullName}</strong>. Use the
                  Consent Gate on the left to inspect the Demo Report or upload
                  your own summary.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {state.cibilAnalysis.findings.map((finding) => (
                    <div
                      key={finding.id}
                      className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F2C59]">
                          {finding.severity === "high" ? (
                            <AlertTriangle className="h-4 w-4 text-red-700" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-[#1E7A46]" />
                          )}
                          <span>{finding.title}</span>
                        </h3>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            finding.severity === "high"
                              ? "bg-red-100 text-red-800"
                              : finding.severity === "medium"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-[#EAF5EE] text-[#1E7A46]"
                          }`}
                        >
                          {finding.severity} priority
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-[#1F2937]">
                        {finding.plainExplanation}
                      </p>
                      <div className="mt-2.5 rounded-md border border-[#E4DCCB] bg-white px-3 py-2 text-xs text-[#0F2C59]">
                        <strong>Next Action:</strong> {finding.recommendedAction}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Payment Reminders + Official Dispute Process */}
            <div className="grid gap-5 sm:grid-cols-2">
              <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#0F2C59]">
                  <Bell className="h-4 w-4" />
                  <h3 className="text-sm font-semibold">
                    Payment Reminder Discipline
                  </h3>
                </div>
                <p className="text-xs text-[#525D6D]">
                  Enable due-date reminders 3 days before EMI or card billing
                  cycles to protect payment history.
                </p>
                <button
                  type="button"
                  onClick={toggleReminder}
                  className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold ${
                    state.cibilAnalysis.paymentReminderEnabled
                      ? "border-[#1E7A46] bg-[#EAF5EE] text-[#1E7A46]"
                      : "border-[#E4DCCB] bg-[#FAF6EE] text-[#1F2937]"
                  }`}
                >
                  {state.cibilAnalysis.paymentReminderEnabled
                    ? "Payment Reminders: Active"
                    : "Enable Payment Reminders"}
                </button>
              </section>

              <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-2.5">
                <h3 className="text-sm font-semibold text-[#0F2C59]">
                  Official Bureau Dispute Guidance
                </h3>
                <p className="text-xs text-[#525D6D]">
                  Only licensed credit bureaus can correct inaccurate entries.
                  Munshi Ji cannot alter your CIBIL score directly.
                </p>
                <ol className="list-decimal pl-4 text-xs text-[#1F2937] space-y-1">
                  <li>Gather loan closure NOC or payment receipt proof.</li>
                  <li>
                    Note the Control Number (CN) on your official bureau report.
                  </li>
                  <li>Submit a dispute on the official TransUnion CIBIL portal.</li>
                </ol>
                <a
                  href="https://www.cibil.com/dispute-resolution"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#0F2C59] hover:underline"
                >
                  <span>Official CIBIL Dispute Portal</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </section>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
