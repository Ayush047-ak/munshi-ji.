"use client";

import { RotateCcw, UserCheck } from "lucide-react";
import type { UserPersona } from "@/types/munshi";

export function PersonaSwitcherBar({
  personas,
  activePersonaId,
  onSwitch,
  onReset,
  busy = false,
}: {
  personas: UserPersona[];
  activePersonaId: string;
  onSwitch: (id: string) => void;
  onReset: () => void;
  busy?: boolean;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-xl border border-[#E4DCCB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5 sm:items-center">
        <UserCheck
          className="mt-0.5 h-5 w-5 shrink-0 text-[#0F2C59] sm:mt-0"
          aria-hidden="true"
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#525D6D]">
            Active Demo Persona (Simulated Access)
          </p>
          <p className="text-xs text-[#525D6D]">
            Switch roles to test borrower, no-history learner, and sponsor
            perspectives.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {personas.map((p) => {
          const active = p.id === activePersonaId;
          return (
            <button
              key={p.id}
              type="button"
              disabled={busy}
              onClick={() => onSwitch(p.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-[#0F2C59] bg-[#0F2C59] text-white"
                  : "border-[#E4DCCB] bg-[#FAF6EE] text-[#1F2937] hover:bg-[#F3EDE0]"
              }`}
            >
              {p.fullName}
            </button>
          );
        })}

        <button
          type="button"
          disabled={busy}
          onClick={onReset}
          title="Reset all demo records to initial state"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#525D6D] hover:bg-[#F3EDE0]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset Demo</span>
        </button>
      </div>
    </div>
  );
}
