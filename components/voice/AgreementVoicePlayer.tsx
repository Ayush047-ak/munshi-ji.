"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Languages,
  Loader2,
  Pause,
  Play,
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
  statusNote: string;
}

interface VoiceResponse {
  mode: "elevenlabs" | "demo_fallback";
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
  fallbackReason: string | null;
  languages: LanguageStatus[];
}

const CLAUSES: { key: ClauseKey; label: string }[] = [
  { key: "full", label: "Complete Summary" },
  { key: "principal_interest", label: "Principal & Interest" },
  { key: "schedule", label: "Instalments & Dates" },
  { key: "obligations_late", label: "Late Terms & Obligations" },
];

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
      statusNote: "Checking server configuration...",
    },
    {
      code: "hi",
      label: "Hindi (हिन्दी)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      statusNote: "Checking server configuration...",
    },
    {
      code: "mr",
      label: "Marathi (मराठी)",
      availableForLiveElevenLabs: false,
      voiceIdConfigured: false,
      statusNote: "Checking server configuration...",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceData, setVoiceData] = useState<VoiceResponse | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAllPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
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
  }, [agreement.id]);

  const playFromResponse = (data: VoiceResponse) => {
    stopAllPlayback();

    if (data.mode === "elevenlabs" && data.audioBase64 && data.mimeType) {
      const src = `data:${data.mimeType};base64,${data.audioBase64}`;
      const audio = new Audio(src);
      audioRef.current = audio;
      audio.onended = () => setIsPlaying(false);
      audio.onerror = () => {
        setIsPlaying(false);
        setError("Unable to play audio stream in this browser.");
      };
      void audio.play();
      setIsPlaying(true);
      return;
    }

    // Clearly labelled Demo Fallback using browser SpeechSynthesis when available
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(data.scriptText);
      utter.lang =
        data.language === "hi"
          ? "hi-IN"
          : data.language === "mr"
            ? "mr-IN"
            : "en-IN";
      utter.rate = 0.95;
      utter.onend = () => setIsPlaying(false);
      utter.onerror = () => setIsPlaying(false);
      window.speechSynthesis.speak(utter);
      setIsPlaying(true);
    }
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
        throw new Error(data.error || "Failed to prepare agreement explanation.");
      }

      const typed = data as VoiceResponse;
      setVoiceData(typed);
      if (typed.languages) setLanguages(typed.languages);
      playFromResponse(typed);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to generate agreement explanation."
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlayPause = () => {
    if (!voiceData) {
      void handleExplain(clauseKey);
      return;
    }

    if (voiceData.mode === "elevenlabs" && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        void audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      if (isPlaying) {
        window.speechSynthesis.cancel();
        setIsPlaying(false);
      } else {
        playFromResponse(voiceData);
      }
    }
  };

  const handleReplay = () => {
    if (!voiceData) {
      void handleExplain(clauseKey);
      return;
    }
    playFromResponse(voiceData);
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
              Listen to exact principal, interest, schedule, and party
              obligations before accepting.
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
            ? "Live ElevenLabs Ready"
            : "Demo Fallback Mode"}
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
              stopAllPlayback();
            }}
            className="rounded-lg border border-[#E4DCCB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937]"
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}{" "}
                {lang.availableForLiveElevenLabs
                  ? "(ElevenLabs Live)"
                  : "(Demo Script + Fallback Voice)"}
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
          <span>{loading ? "Preparing Audio..." : "Explain Agreement"}</span>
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
        <div className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Playback Controls & Verified Transcript */}
      {voiceData && (
        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3.5 space-y-3">
          {voiceData.mode === "demo_fallback" && (
            <div className="rounded-md border border-[#D6C7A9] bg-[#F7F1E3] px-3 py-2 text-[11px] text-[#6B4E1B]">
              <strong>Demo Voice Fallback Active (Not Live ElevenLabs Audio):</strong>{" "}
              {voiceData.fallbackReason} Playing verified script via browser
              speech synthesis where supported.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayPause}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A2042]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E4DCCB] bg-[#FAF6EE] px-3 py-1.5 text-xs font-semibold text-[#0F2C59] hover:bg-[#F3EDE0]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
            </div>

            {voiceData.accuracy.passed && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E7A46]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Amounts &amp; Dates Verified Against Agreement</span>
              </span>
            )}
          </div>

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
        <strong>Disclaimer:</strong> This explanation is AI-generated from
        structured agreement fields to help you understand the terms. Listening
        to audio does not constitute a legal signature; the original written
        agreement governs.
      </p>
    </section>
  );
}
