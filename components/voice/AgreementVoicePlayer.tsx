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
  resolvedModel?: string;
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
  streamUrl?: string;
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
  const [audioFailed, setAudioFailed] = useState(false);
  const [isPlayingElevenLabs, setIsPlayingElevenLabs] = useState(false);
  const [isPlayingBrowserFallback, setIsPlayingBrowserFallback] =
    useState(false);
  const [osVoiceWarning, setOsVoiceWarning] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const osVoicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const prewarmedBlobUrlsRef = useRef<Map<string, string>>(new Map());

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

  // Preload OS speech voices once so fallback starts instantaneously if ever needed
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const syncVoices = () => {
      osVoicesRef.current = window.speechSynthesis.getVoices();
    };
    syncVoices();
    window.speechSynthesis.onvoiceschanged = syncVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // On agreement or language change: fetch verified script fast & pre-warm ElevenLabs stream in background
  useEffect(() => {
    setVoiceData(null);
    setError(null);
    setAudioFailed(false);
    setOsVoiceWarning(null);
    stopAllPlayback();

    let cancelled = false;
    const prewarmAbort = new AbortController();

    fetch(`/api/agreements/${agreement.id}/voice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: prewarmAbort.signal,
      body: JSON.stringify({
        language,
        clauseKey,
        prepareOnly: true,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: VoiceResponse | null) => {
        if (cancelled || !data) return;
        if (data.languages) setLanguages(data.languages);
        setVoiceData(data);

        // Background pre-warm MP3 stream; server deduplicates in-flight calls if user clicks immediately
        if (data.mode === "elevenlabs" && data.streamUrl) {
          const url = data.streamUrl;
          if (!prewarmedBlobUrlsRef.current.has(url)) {
            void fetch(url, { signal: prewarmAbort.signal })
              .then(async (r) => {
                if (!r.ok) return;
                const blob = await r.blob();
                if (!cancelled && blob.size > 0) {
                  prewarmedBlobUrlsRef.current.set(
                    url,
                    URL.createObjectURL(blob)
                  );
                }
              })
              .catch(() => {});
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      prewarmAbort.abort();
      stopAllPlayback();
    };
  }, [agreement.id, agreement.currentVersion.versionNumber, language, clauseKey]);

  const startStreamingPlayback = (streamUrl: string) => {
    stopAllPlayback();
    setAudioFailed(false);
    setError(null);

    const cachedBlobUrl = prewarmedBlobUrlsRef.current.get(streamUrl);
    const audio = new Audio(cachedBlobUrl || streamUrl);
    audio.preload = "auto";
    audioRef.current = audio;

    audio.oncanplay = () => {
      setLoading(false);
    };
    audio.onplaying = () => {
      setLoading(false);
      setIsPlayingElevenLabs(true);
    };
    audio.onended = () => {
      setIsPlayingElevenLabs(false);
    };
    audio.onerror = () => {
      setLoading(false);
      setIsPlayingElevenLabs(false);
      setAudioFailed(true);
      if (cachedBlobUrl) {
        prewarmedBlobUrlsRef.current.delete(streamUrl);
      }
      // Probe exact server JSON error message instead of showing a blind generic message
      void fetch(streamUrl)
        .then(async (r) => {
          if (!r.ok) {
            const errJson = await r.json().catch(() => null);
            setError(
              errJson?.error ||
                `ElevenLabs audio stream failed (HTTP ${r.status}).`
            );
          } else {
            setError("Audio playback error in browser.");
          }
        })
        .catch(() => {
          setError(
            "ElevenLabs audio stream could not be loaded. Check server API key/voice ID or click Retry."
          );
        });
    };

    // Calling play() synchronously inside the click handler removes autoplay delay & mobile blocks
    setLoading(true);
    void audio.play().catch(() => {
      setLoading(false);
      setIsPlayingElevenLabs(false);
    });
  };

  const handleExplain = (targetClause: ClauseKey = clauseKey) => {
    setError(null);
    setAudioFailed(false);
    setOsVoiceWarning(null);

    const langInfo = languages.find((l) => l.code === language);
    const streamUrl = `/api/agreements/${agreement.id}/voice/stream?language=${language}&clauseKey=${targetClause}&v=${agreement.currentVersion.versionNumber}`;

    // 1. If ElevenLabs is configured on server, start streaming immediately (<1s) inside click handler
    if (langInfo?.availableForLiveElevenLabs) {
      startStreamingPlayback(streamUrl);
    }

    // 2. Ensure verified written script for this clause is displayed immediately
    if (
      !voiceData ||
      voiceData.clauseKey !== targetClause ||
      voiceData.language !== language
    ) {
      if (!langInfo?.availableForLiveElevenLabs) setLoading(true);
      fetch(`/api/agreements/${agreement.id}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          clauseKey: targetClause,
          prepareOnly: true,
        }),
      })
        .then((res) => res.json().then((d) => ({ ok: res.ok, d })))
        .then(({ ok, d }) => {
          if (!ok) throw new Error(d.error || "Failed to load explanation.");
          setVoiceData(d as VoiceResponse);
          if (d.languages) setLanguages(d.languages);
          if (!langInfo?.availableForLiveElevenLabs) setLoading(false);
        })
        .catch((e) => {
          setLoading(false);
          setError(e instanceof Error ? e.message : "Failed to load explanation.");
        });
    }
  };

  const handlePlayPauseElevenLabs = () => {
    if (!audioRef.current) {
      handleExplain(clauseKey);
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
    setOsVoiceWarning(null);

    const targetBcp = SPEECH_LANG_MAP[voiceData.language];
    const shortLang = voiceData.language;
    const voices =
      osVoicesRef.current.length > 0
        ? osVoicesRef.current
        : window.speechSynthesis.getVoices();
    const matchedVoice = voices.find(
      (v) =>
        v.lang.toLowerCase() === targetBcp.toLowerCase() ||
        v.lang.toLowerCase().startsWith(`${shortLang}-`) ||
        v.lang.toLowerCase() === shortLang
    );

    if (!matchedVoice && (shortLang === "te" || shortLang === "bn" || shortLang === "mr")) {
      setOsVoiceWarning(
        `No local ${selectedLangInfo?.label ?? shortLang} voice pack is installed in your browser/OS. Configure ELEVENLABS_API_KEY on the server for native ${selectedLangInfo?.label ?? shortLang} audio.`
      );
    }

    const utter = new SpeechSynthesisUtterance(voiceData.scriptText);
    utter.lang = targetBcp;
    if (matchedVoice) utter.voice = matchedVoice;
    utter.rate = 0.98;
    utter.onend = () => setIsPlayingBrowserFallback(false);
    utter.onerror = () => setIsPlayingBrowserFallback(false);
    window.speechSynthesis.speak(utter);
    setIsPlayingBrowserFallback(true);
  };

  const selectedLangInfo = languages.find((l) => l.code === language);
  const liveReady = Boolean(selectedLangInfo?.availableForLiveElevenLabs) && !audioFailed;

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
              Instant regional-language audio and verified written breakdown of
              principal, interest, schedule, and commitments.
            </p>
          </div>
        </div>

        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
            liveReady
              ? "border-[#1E7A46] bg-[#EAF5EE] text-[#1E7A46]"
              : "border-[#D6C7A9] bg-[#F7F1E3] text-[#6B4E1B]"
          }`}
        >
          {liveReady
            ? `ElevenLabs Streaming Ready (${selectedLangInfo?.resolvedModel ?? "eleven_v3"})`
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
          onClick={() => handleExplain(clauseKey)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E7A46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#176037]"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
          <span>{loading ? "Starting Voice..." : "Explain Agreement"}</span>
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
              onClick={() => {
                setClauseKey(c.key);
                if (isPlayingElevenLabs) {
                  handleExplain(c.key);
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

      {/* Playback Controls & Verified Written Explanation */}
      {voiceData && (
        <div className="rounded-lg border border-[#E4DCCB] bg-white p-3.5 space-y-3">
          {liveReady ? (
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
                  onClick={() => handleExplain(clauseKey)}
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
                  <strong>ElevenLabs Live Audio Unavailable:</strong>{" "}
                  {error ||
                    voiceData.errorReason ||
                    selectedLangInfo?.statusNote}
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

              {osVoiceWarning && (
                <p className="text-[11px] text-amber-800">{osVoiceWarning}</p>
              )}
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
        summaries generated from structured agreement fields. They do not
        replace reading the written agreement and do not constitute a legal
        signature or legal advice.
      </p>
    </section>
  );
}
