"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ExternalLink,
  FileUp,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import type {
  CreditProfile,
  CreditReportFinding,
  UserPersona,
} from "@/types/munshi";

interface CibilStateResponse {
  activePersona: UserPersona;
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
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

  const handleAnalyzeExisting = async () => {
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
      setMessage("Credit profile analysed with your recorded consent.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error analysing profile.");
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      const text = await file.text();
      setUploadText(text.slice(0, 60000));
    } else {
      setUploadText("");
    }
  };

  const handleAnalyzeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) {
      setError("Please tick explicit consent before processing your report.");
      return;
    }
    if (!selectedFile && !uploadText.trim()) {
      setError(
        "Upload a .pdf, .json, .csv, or .txt credit summary or paste your report metrics below."
      );
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      let res: Response;
      if (selectedFile && selectedFile.name.toLowerCase().endsWith(".pdf")) {
        const formData = new FormData();
        formData.append("consentGranted", "true");
        formData.append("file", selectedFile);
        res = await fetch("/api/cibil/analyze", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/cibil/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "analyze_upload",
            consentGranted: true,
            fileName: uploadFileName || "Pasted_Credit_Summary.txt",
            rawContent: uploadText,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload analysis failed.");
      setMessage(
        "Uploaded credit report analysed. Official facts and AI observations are separated below."
      );
      setSelectedFile(null);
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to parse report.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReport = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/cibil/analyze", { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete report data.");
      setConsentChecked(false);
      setUploadFileName("");
      setUploadText("");
      setSelectedFile(null);
      setMessage("Stored credit report summary deleted and consent revoked.");
      await fetchState();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Deletion failed.");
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
      subtitle="Review your credit report with explicit consent, separate factual bureau entries from guidance, and follow prioritised steps."
    >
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
          {/* Left 5 cols: Consent + Upload / Profile Review */}
          <div className="space-y-5 lg:col-span-5">
            <section className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]" />
                <div>
                  <h2 className="text-base font-semibold text-[#0F2C59]">
                    1. Explicit Consent Gate
                  </h2>
                  <p className="mt-1 text-xs text-[#525D6D]">
                    Munshi Ji does not connect directly to credit bureaus and
                    never reads report details without your explicit consent.
                    You retain full control to delete stored report data.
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
                  I consent to Munshi Ji analysing the credit report summary I
                  upload or review for educational guidance. I understand
                  Munshi Ji cannot modify official bureau scores or guarantee
                  any score increase.
                </span>
              </label>

              <div className="border-t border-[#E4DCCB] pt-4 space-y-2.5">
                <h3 className="text-sm font-semibold text-[#0F2C59]">
                  Review Current Profile Summary ({state.activePersona.fullName})
                </h3>
                <p className="text-xs text-[#525D6D]">
                  Current recorded score:{" "}
                  <strong>
                    {state.creditProfile.officialScore ?? "No Bureau File"}
                  </strong>
                  {state.creditProfile.utilisationPct !== null
                    ? ` • Utilisation: ${state.creditProfile.utilisationPct}%`
                    : ""}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAnalyzeExisting}
                  className="w-full rounded-lg bg-[#0F2C59] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2042] disabled:opacity-60"
                >
                  {busy ? "Analysing..." : "Consent & Analyse Profile Summary"}
                </button>
              </div>
            </section>

            {/* Upload User Report (PDF, JSON, CSV, TXT) */}
            <form
              onSubmit={handleAnalyzeUpload}
              className="rounded-xl border border-[#E4DCCB] bg-white p-5 space-y-3"
            >
              <h3 className="text-sm font-semibold text-[#0F2C59]">
                Upload Your Credit Report (.pdf, .json, .csv, .txt)
              </h3>
              <p className="text-xs text-[#525D6D]">
                Upload an unlocked text PDF or summary file (max 2 MB), or
                paste metrics below.
              </p>

              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#0F2C59]/40 bg-[#FAF6EE] px-4 py-3 text-xs font-medium text-[#0F2C59] hover:bg-[#F3EDE0]">
                <FileUp className="h-4 w-4" />
                <span>
                  {uploadFileName || "Choose .pdf / .json / .csv / .txt file"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.json,.csv,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {(!selectedFile ||
                !selectedFile.name.toLowerCase().endsWith(".pdf")) && (
                <textarea
                  rows={4}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  placeholder="Or paste summary text, e.g.: CIBIL Score: 640, Utilisation: 54%, Missed Payments: 1, Dues: 18500, Discrepancy: Closed loan still marked active"
                  className="w-full rounded-lg border border-[#E4DCCB] bg-white p-2.5 text-xs text-[#1F2937] focus:border-[#0F2C59] focus:outline-none"
                />
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg border border-[#1E7A46] bg-[#EAF5EE] px-4 py-2.5 text-xs font-semibold text-[#1E7A46] hover:bg-[#dcf0e3] disabled:opacity-60"
              >
                Consent &amp; Analyse Uploaded Report
              </button>

              {(state.cibilAnalysis.lastFileName ||
                state.creditProfile.officialScore !== null) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteReport}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Stored Report &amp; Revoke Consent</span>
                </button>
              )}
            </form>
          </div>

          {/* Right 7 cols: Prioritised Findings (Official Facts vs AI Observations) */}
          <div className="space-y-5 lg:col-span-7">
            <section className="rounded-xl border border-[#E4DCCB] bg-white p-5">
              <div className="border-b border-[#E4DCCB] pb-3">
                <h2 className="text-base font-semibold text-[#0F2C59]">
                  Prioritised Action Plan
                </h2>
                <p className="text-xs text-[#525D6D]">
                  {state.cibilAnalysis.lastFileName
                    ? `Source reviewed: ${state.cibilAnalysis.lastFileName}`
                    : "Grant consent and run an analysis on the left to review report facts and recommendations."}
                </p>
              </div>

              {state.cibilAnalysis.findings.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#525D6D]">
                  No report analysed yet. Complete the Consent Gate on the left
                  to review your credit profile or upload a report file.
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {state.cibilAnalysis.findings.map((finding) => (
                    <div
                      key={finding.id}
                      className="rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F2C59]">
                          {finding.severity === "high" ? (
                            <AlertTriangle className="h-4 w-4 text-red-700" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-[#1E7A46]" />
                          )}
                          <span>{finding.title}</span>
                        </h3>
                        <span className="rounded bg-white border border-[#E4DCCB] px-2 py-0.5 text-[11px] font-semibold text-[#0F2C59]">
                          Priority {finding.priority}
                        </span>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2 text-xs">
                        <div className="rounded border border-[#E4DCCB] bg-white p-2.5">
                          <p className="font-semibold text-[#0F2C59]">
                            Official Report Fact
                          </p>
                          <p className="mt-1 text-[#1F2937]">
                            {finding.officialFact}
                          </p>
                        </div>
                        <div className="rounded border border-[#B8D4C2] bg-[#EAF5EE]/60 p-2.5">
                          <p className="font-semibold text-[#1E7A46]">
                            AI Guidance Observation
                          </p>
                          <p className="mt-1 text-[#1F2937]">
                            {finding.aiObservation}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-md border border-[#E4DCCB] bg-white px-3 py-2 text-xs text-[#0F2C59]">
                        <strong>Recommended Next Step:</strong>{" "}
                        {finding.recommendedAction}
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
                  Only licensed credit bureaus can update inaccurate entries.
                  Munshi Ji cannot modify your CIBIL score directly.
                </p>
                <ol className="list-decimal pl-4 text-xs text-[#1F2937] space-y-1">
                  <li>Gather loan closure NOC or payment receipt proof.</li>
                  <li>
                    Note the Control Number (CN) on your official bureau report.
                  </li>
                  <li>
                    Submit a dispute on the official TransUnion CIBIL portal.
                  </li>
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
