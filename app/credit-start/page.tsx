"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PersonaSwitcherBar } from "@/components/ui/PersonaSwitcherBar";
import { ProvenanceBadge } from "@/components/ui/ProvenanceBadge";
import type { CreditProfile, UserPersona } from "@/types/munshi";

interface LessonItem {
  id: string;
  title: string;
  summary: string;
  keyTakeaway: string;
  checklistLabel: string;
}

const LESSONS: LessonItem[] = [
  {
    id: "understand_score",
    title: "1. What Credit History & Credit Scores Actually Are",
    summary:
      "A credit report records how reliably you repay formal loans and credit cards. Credit bureaus (such as TransUnion CIBIL) summarise this history into a 3-digit score (300–900) only after you have eligible reported credit activity.",
    keyTakeaway:
      "Having no credit history is NOT a bad score—it simply means a credit file does not exist yet.",
    checklistLabel:
      "I understand the difference between having 'No Credit History' and a 'Low Credit Score'.",
  },
  {
    id: "utilisation_rule",
    title: "2. Credit Utilisation: Stay Under 30%",
    summary:
      "Credit utilisation is the percentage of your available credit limit you use. If your card limit is ₹20,000 and your statement shows ₹14,000, your utilisation is 70%—which signals credit stress.",
    keyTakeaway:
      "Keeping usage under 30% (ideally 10%–25%) shows disciplined borrowing.",
    checklistLabel:
      "I will keep credit utilisation below 30% of any future credit limit.",
  },
  {
    id: "on_time_habit",
    title: "3. Repayment Discipline & Full-Due Rule",
    summary:
      "Always pay the Total Amount Due before the due date. Paying only the 'Minimum Amount Due' triggers steep interest charges (often 36%–42% annually on cards) even if a late fee is avoided.",
    keyTakeaway:
      "Never treat a credit limit as extra income—only spend what your bank balance can repay.",
    checklistLabel:
      "I know why paying the full statement due (not just minimum due) protects my finances.",
  },
  {
    id: "avoid_unnecessary_loans",
    title: "4. Avoid Taking Unnecessary Loans Just for a Score",
    summary:
      "Borrowing money you do not need—or stacking multiple Buy-Now-Pay-Later (BNPL) EMIs—adds interest costs and increases the risk of missed payments.",
    keyTakeaway:
      "Munshi Ji never recommends taking an unnecessary loan solely to build a score.",
    checklistLabel:
      "I will avoid unnecessary loans or impulse BNPL stacking just to build credit history.",
  },
  {
    id: "secured_option_basics",
    title: "5. Safe First-Credit Pathways (When Ready)",
    summary:
      "When you genuinely need a starter credit line, eligible FD-backed secured credit cards (issued against a fixed deposit you already own) carry lower approval barriers and controlled limits.",
    keyTakeaway:
      "Compare fees, bank terms, and your own monthly cash flow before applying for any secured product.",
    checklistLabel:
      "I reviewed how eligible FD-backed secured credit products work when genuinely needed.",
  },
];

interface StateResponse {
  activePersona: UserPersona;
  personas: UserPersona[];
  creditProfile: CreditProfile;
  creditStartProgress: { completedStepIds: string[]; updatedAt: string };
}

export default function CreditStartPage() {
  const [state, setState] = useState<StateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchState = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load CreditStart state.");
      const data = (await res.json()) as StateResponse;
      setState(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load data.");
    } finally {
      setLoading(false);
    }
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

  const toggleStep = async (stepId: string, currentlyDone: boolean) => {
    try {
      setSavingId(stepId);
      const res = await fetch("/api/credit-start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId, completed: !currentlyDone }),
      });
      if (!res.ok) throw new Error("Could not save checklist step.");
      const data = await res.json();
      setState((prev) =>
        prev
          ? { ...prev, creditStartProgress: data.creditStartProgress }
          : prev
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed.");
    } finally {
      setSavingId(null);
    }
  };

  const completedIds = state?.creditStartProgress.completedStepIds ?? [];
  const completionPct = Math.round((completedIds.length / LESSONS.length) * 100);

  return (
    <AppShell
      title="CreditStart — No Credit History"
      subtitle="A beginner-friendly learning journey to build responsible credit habits without taking unnecessary debt."
    >
      {state && (
        <PersonaSwitcherBar
          personas={state.personas}
          activePersonaId={state.activePersona.id}
          onSwitch={handlePersonaSwitch}
          onReset={handleReset}
        />
      )}

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && !state ? (
        <div className="rounded-xl border border-[#E4DCCB] bg-white p-8 text-sm text-[#525D6D]">
          Loading your CreditStart learning plan...
        </div>
      ) : state ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 8 cols: Lessons */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-xl border border-[#D6C7A9] bg-[#F7F1E3] p-4">
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59]"
                  aria-hidden="true"
                />
                <div className="text-sm text-[#1F2937]">
                  <p className="font-semibold text-[#0F2C59]">
                    Important Safeguard for First-Time Users
                  </p>
                  <p className="mt-1">
                    {state.creditProfile.officialScore === null ? (
                      <>
                        <strong>{state.activePersona.fullName}</strong>{" "}
                        currently has <strong>no official bureau file</strong>.
                        Munshi Ji strictly never invents a fake CIBIL score for
                        users without credit history, and never recommends
                        unnecessary loans just to create a file.
                      </>
                    ) : (
                      <>
                        Even with an existing demo score (
                        <strong>{state.creditProfile.officialScore}</strong>),
                        revisiting these core habits keeps future credit usage
                        disciplined.
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {LESSONS.map((lesson) => {
              const done = completedIds.includes(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="rounded-xl border border-[#E4DCCB] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h2 className="text-base font-semibold text-[#0F2C59] sm:text-lg">
                      {lesson.title}
                    </h2>
                    {done && (
                      <span className="shrink-0 rounded-md bg-[#EAF5EE] px-2.5 py-0.5 text-xs font-semibold text-[#1E7A46]">
                        Completed
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-[#1F2937]">{lesson.summary}</p>
                  <div className="mt-3 rounded-lg bg-[#FAF6EE] px-3.5 py-2.5 text-xs text-[#0F2C59]">
                    <strong>Key Takeaway:</strong> {lesson.keyTakeaway}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Right 4 cols: Interactive Checklist */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#E4DCCB] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#0F2C59]">
                  Personalised Readiness Checklist
                </h2>
                <ProvenanceBadge provenance="user_entered" />
              </div>
              <p className="mt-1 text-xs text-[#525D6D]">
                For {state.activePersona.fullName}
              </p>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#525D6D]">Progress</span>
                  <span className="text-[#1E7A46]">
                    {completedIds.length} / {LESSONS.length} ({completionPct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F3EDE0]">
                  <div
                    className="h-full bg-[#1E7A46] transition-all"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {LESSONS.map((lesson) => {
                  const checked = completedIds.includes(lesson.id);
                  const isBusy = savingId === lesson.id;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleStep(lesson.id, checked)}
                      className={`flex w-full items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition-colors ${
                        checked
                          ? "border-[#B8D4C2] bg-[#EAF5EE] text-[#1F2937]"
                          : "border-[#E4DCCB] bg-[#FAF6EE] text-[#1F2937] hover:bg-[#F3EDE0]"
                      }`}
                    >
                      {checked ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E7A46]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#525D6D]" />
                      )}
                      <span>{lesson.checklistLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 border-t border-[#E4DCCB] pt-4">
                <Link
                  href="/kundali"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F2C59] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A2042]"
                >
                  <span>View Progress in Credit Kundali</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </AppShell>
  );
}
