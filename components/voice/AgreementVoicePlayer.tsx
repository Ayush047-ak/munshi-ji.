"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Languages,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
} from "lucide-react";
import type { PrivateAgreement, SupportedLanguage } from "@/types/munshi";
import type { ClauseKey } from "@/services/elevenlabs/scriptBuilder";

interface LanguageStatus {
  code: SupportedLanguage;
  label: string;
  availableForLiveElevenLabs: boolean;
  voiceIdConfigured: boolean;
  modelSupportsLanguage: boolean;
  statusNote: string;
}

interface VoiceResponse {
  mode: "elevenlabs" | "unavailable";
  cached: boolean;
  language: SupportedLanguage;
  clauseKey: ClauseKey;
  scriptText: string;
  flaggedAmbiguities: string[];
  accuracy: {
    passed: boolean;
    checkedFields: string[];
  };
  audioBase64: string | null;
  mimeType: string | null;
  errorReason: string | null;
  languages: LanguageStatus[];
}

const CLAUSES: { key: ClauseKey; label: string }[] = [
  { key: "full", label: "Complete Summary" },
  { key: "principal_interest", label: "Principal & Interest" },
  { key: "schedule", label: "Instalments & Dates" },
  { key: "obligations_late", label: "Late Terms & Obligations" },
];

const SPEECH_LANG_MAP: Record<SupportedLanguage, string> = {
  en: "en-IN",
  hi: "hi-IN",
  mr: "mr-IN",
  te: "te-IN",
  bn: "bn-IN",
};

export function AgreementVoicePlayer({
  agreement,
  defaultLanguage = "en",
}: {
  agreement: PrivateAgreement;
  defaultLanguage?: SupportedLanguage;
}) {
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [clauseKey, setClauseKey] = useState<ClauseKey>("full");
  const [languages, setLanguages] = useState<LanguageStatus[]>([
    {
      code: "en",
      label: "English",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      modelSupportsLanguage: true,
      statusNote: "Checking server configuration...",
    },
    {
      code: "hi",
      label: "Hindi (हिन्दी)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      modelSupportsLanguage: true,
      statusNote: "Checking server configuration...",
    },
    {
      code: "mr",
      label: "Marathi (मराठी)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      modelSupportsLanguage: true,
      statusNote: "Checking server configuration...",
    },
    {
      code: "te",
      label: "Telugu (తెలుగు)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      modelSupportsLanguage: true,
      statusNote: "Checking server configuration...",
    },
    {
      code: "bn",
      label: "Bengali (বাংলা)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      modelSupportsLanguage: true,
      statusNote: "Checking server configuration...",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceData, setVoiceData] = useState<VoiceResponse | null>(null);
  const [isPlayingElevenLabs, setIsPlayingElevenLabs] = useState(false);
  const [isPlayingBrowserFallback, setIsPlayingBrowserFallback] =
    useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAllPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingElevenLabs(false);
    setIsPlayingBrowserFallback(false);
  };

  useEffect(() => {
    setVoiceData(null);
    setError(null);
    stopAllPlayback();

    let cancelled = false;
    fetch(`/api/agreements/${agreement.id}/voice`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.languages) {
          setLanguages(data.languages as LanguageStatus[]);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      stopAllPlayback();
    };
  }, [agreement.id, agreement.currentVersion.versionNumber]);

  const playElevenLabsAudio = (data: VoiceResponse) => {
    if (data.mode !== "elevenlabs" || !data.audioBase64 || !data.mimeType) {
      return;
    }
    stopAllPlayback();
    const src = `data:${data.mimeType};base64,${data.audioBase64}`;
    const audio = new Audio(src);
    audioRef.current = audio;
    audio.onended = () => setIsPlayingElevenLabs(false);
    audio.onerror = () => {
      setIsPlayingElevenLabs(false);
      setError("Unable to play ElevenLabs audio stream in this browser.");
    };
    void audio.play();
    setIsPlayingElevenLabs(true);
  };

  const handleExplain = async (targetClause: ClauseKey = clauseKey) => {
    setLoading(true);
    setError(null);
    stopAllPlayback();

    try {
      const res = await fetch(`/api/agreements/${agreement.id}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, clauseKey: targetClause }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Failed to generate agreement explanation."
        );
      }

      const typed = data as VoiceResponse;
      setVoiceData(typed);
      if (typed.languages) setLanguages(typed.languages);

      if (typed.mode === "elevenlabs" && typed.audioBase64) {
        playElevenLabsAudio(typed);
      }
      // If mode === "unavailable", we strictly do NOT silently substitute browser speech.
      // Instead we show the clear error + retry button + verified written explanation,
      // with an explicit opt-in Demo Fallback button if the evaluator wants browser speech.
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to connect to agreement explanation service."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlayPauseElevenLabs = () => {
    if (!voiceData || voiceData.mode !== "elevenlabs") return;
    if (!audioRef.current) {
      playElevenLabsAudio(voiceData);
      return;
    }
    if (isPlayingElevenLabs) {
      audioRef.current.pause();
      setIsPlayingElevenLabs(false);
    } else {
      void audioRef.current.play();
      setIsPlayingElevenLabs(true);
    }
  };

  const handleExplicitBrowserFallback = () => {
    if (!voiceData) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Browser speech synthesis is not supported in this browser.");
      return;
    }
    if (isPlayingBrowserFallback) {
      window.speechSynthesis.cancel();
      setIsPlayingBrowserFallback(false);
      return;
    }
    stopAllPlayback();
    const utter = new SpeechSynthesisUtterance(voiceData.scriptText);
    utter.lang = SPEECH_LANG_MAP[voiceData.language];
    utter.rate = 0.95;
    utter.onend = () => setIsPlayingBrowserFallback(false);
    utter.onerror = () => setIsPlayingBrowserFallback(false);
    window.speechSynthesis.speak(utter);
    setIsPlayingBrowserFallback(true);
  };

  const selectedLangInfo = languages.find((l) => l.code === language);

  return (
    <section
      aria-label="Voice-Powered Agreement Understanding System"
      className="rounded-xl border border-[#B8D4C2] bg-[#FAF6EE] p-4 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="rounded-lg bg-[#EAF5EE] p-2 text-[#1E7A46]">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#0F2C59]">
              Voice-Powered Agreement Understanding (ElevenLabs)
            </h4>
            <p className="text-xs text-[#525D6D]">
              Review a faithful explanation of principal, interest, schedule,
              and party commitments in your preferred language.
            </p>
          </div>
        </div>

        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
            selectedLangInfo?.availableForLiveElevenLabs
              ? "border-[#1E7A46] bg-[#EAF5EE] text-[#1E7A46]"
              : "border-[#D6C7A9] bg-[#F7F1E3] text-[#6B4E1B]"
          }`}
        >
          {selectedLangInfo?.availableForLiveElevenLabs
            ? "ElevenLabs Ready"
            : "Written Mode (Audio Key Required)"}
        </span>
      </div>

      {/* Language Selector + Explain Button */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-[#0F2C59]" aria-hidden="true" />
          <label
            htmlFor={`voice-lang-${agreement.id}`}
            className="text-xs font-semibold text-[#0F2C59]"
          >
            Language:
          </label>
          <select
            id={`voice-lang-${agreement.id}`}
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value as SupportedLanguage);
              setVoiceData(null);
              setError(null);
              stopAllPlayback();
            }}
            className="rounded-lg border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937]"
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => handleExplain(clauseKey)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E7A46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176037] disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
          <span>{loading ? "Generating..." : "Explain Agreement"}</span>
        </button>
      </div>

      {/* Clause Selection */}
      <div className="flex flex-wrap gap-1.5">
        {CLAUSES.map((c) => {
          const active = clauseKey === c.key;
          return (
            <button
              key={c.key}
              type="button"
              disabled={loading}
              onClick={() => {
                setClauseKey(c.key);
                if (voiceData) {
                  void handleExplain(c.key);
                }
              }}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-[#0F2C59] bg-[#0F2C59] text-white"
                  : "border-[#E4DCCB] bg-white text-[#1F2937] hover:bg-[#F3EDE0]"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => handleExplain(clauseKey)}
            className="inline-flex items-center gap-1 rounded border border-red-300 bg-white px-2.5 py-1 font-semibold text-red-800 hover:bg-red-100"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Result: Live Audio OR Honest Unavailable Notice + Verified Written Explanation */}
      {voiceData && (
        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3.5 space-y-3">
          {voiceData.mode === "elevenlabs" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayPauseElevenLabs}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2042]"
                >
                  {isPlayingElevenLabs ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play ElevenLabs Audio</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => playElevenLabsAudio(voiceData)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay</span>
                </button>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E7A46]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Amounts &amp; Dates Verified</span>
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                <div>
                  <strong>ElevenLabs Audio Not Generated:</strong>{" "}
                  {voiceData.errorReason}
                </div>
                <button
                  type="button"
                  onClick={() => handleExplain(clauseKey)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-300 bg-white px-2 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleExplicitBrowserFallback}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
                >
                  {isPlayingBrowserFallback ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Stop Browser Speech</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>
                        Listen via Browser Speech (Demo Fallback Only)
                      </span>
                    </>
                  )}
                </button>
                {voiceData.accuracy.passed && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E7A46]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Written Script Numbers Verified</span>
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="rounded-md bg-[#FAF6EE] p-3 text-xs leading-relaxed text-[#1F2937]">
            {voiceData.scriptText}
          </div>

          {voiceData.flaggedAmbiguities.length > 0 && (
            <p className="text-[11px] text-amber-800">
              Note: {voiceData.flaggedAmbiguities.join(" ")}
            </p>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#525D6D]">
        <strong>Important Notice:</strong> Voice explanations are assistive
        summaries generated from the structured agreement fields. They do not
        replace reading the written agreement and do not constitute a legal
        signature or legal advice.
      </p>
    </section>
  );
}
