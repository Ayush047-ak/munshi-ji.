import fs from "fs";
import os from "os";
import path from "path";
import type { SupportedLanguage } from "@/types/munshi";
import type { ClauseKey } from "./scriptBuilder";

const AUDIO_CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "munshi-ji-runtime", "audio-cache")
  : path.join(process.cwd(), "data", "runtime", "audio-cache");

export interface LanguageSupportStatus {
  code: SupportedLanguage;
  label: string;
  availableForLiveElevenLabs: boolean;
  voiceIdConfigured: boolean;
  statusNote: string;
}

export function getElevenLabsConfig() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim() || "";
  const modelId =
    process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_multilingual_v2";
  const voices: Record<SupportedLanguage, string> = {
    en: process.env.ELEVENLABS_VOICE_EN?.trim() || "",
    hi: process.env.ELEVENLABS_VOICE_HI?.trim() || "",
    mr: process.env.ELEVENLABS_VOICE_MR?.trim() || "",
  };

  return {
    hasApiKey: Boolean(apiKey),
    apiKey,
    modelId,
    voices,
  };
}

/**
 * Only marks a language as live-available when both ELEVENLABS_API_KEY and a
 * tested voice ID for that language are configured in server env vars.
 */
export function getSupportedLanguageStatuses(): LanguageSupportStatus[] {
  const cfg = getElevenLabsConfig();

  const defs: { code: SupportedLanguage; label: string }[] = [
    { code: "en", label: "English" },
    { code: "hi", label: "Hindi (हिन्दी)" },
    { code: "mr", label: "Marathi (मराठी)" },
  ];

  return defs.map((d) => {
    const voiceConfigured = Boolean(cfg.voices[d.code]);
    const liveReady = cfg.hasApiKey && voiceConfigured;
    return {
      code: d.code,
      label: d.label,
      availableForLiveElevenLabs: liveReady,
      voiceIdConfigured: voiceConfigured,
      statusNote: liveReady
        ? "Live ElevenLabs Voice Ready"
        : cfg.hasApiKey
          ? "Voice ID not configured/verified yet — Demo Fallback active"
          : "Demo Fallback (ELEVENLABS_API_KEY not configured)",
    };
  });
}

function getCacheFilePath(
  agreementId: string,
  versionNumber: number,
  language: SupportedLanguage,
  clauseKey: ClauseKey
): string {
  const safeId = agreementId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(
    AUDIO_CACHE_DIR,
    `${safeId}_v${versionNumber}_${language}_${clauseKey}.mp3`
  );
}

export async function synthesizeWithElevenLabsOrFallback(params: {
  agreementId: string;
  versionNumber: number;
  language: SupportedLanguage;
  clauseKey: ClauseKey;
  scriptText: string;
}): Promise<{
  mode: "elevenlabs" | "demo_fallback";
  cached: boolean;
  audioBase64: string | null;
  mimeType: string | null;
  fallbackReason: string | null;
}> {
  const cfg = getElevenLabsConfig();
  const voiceId = cfg.voices[params.language];

  if (!cfg.hasApiKey) {
    return {
      mode: "demo_fallback",
      cached: false,
      audioBase64: null,
      mimeType: null,
      fallbackReason:
        "ELEVENLABS_API_KEY is not configured in server environment variables.",
    };
  }

  if (!voiceId) {
    return {
      mode: "demo_fallback",
      cached: false,
      audioBase64: null,
      mimeType: null,
      fallbackReason: `No verified ElevenLabs voice ID configured for language "${params.language}".`,
    };
  }

  const cachePath = getCacheFilePath(
    params.agreementId,
    params.versionNumber,
    params.language,
    params.clauseKey
  );

  if (fs.existsSync(cachePath)) {
    const cachedBuf = fs.readFileSync(cachePath);
    return {
      mode: "elevenlabs",
      cached: true,
      audioBase64: cachedBuf.toString("base64"),
      mimeType: "audio/mpeg",
      fallbackReason: null,
    };
  }

  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": cfg.apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: params.scriptText,
          model_id: cfg.modelId,
          voice_settings: {
            stability: 0.55,
            similarity_boost: 0.75,
          },
        }),
      }
    );

    if (!response.ok) {
      return {
        mode: "demo_fallback",
        cached: false,
        audioBase64: null,
        mimeType: null,
        fallbackReason: `ElevenLabs API returned HTTP ${response.status}. Falling back cleanly to demo voice mode.`,
      };
    }

    const arrayBuf = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);

    if (!fs.existsSync(AUDIO_CACHE_DIR)) {
      fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(cachePath, buffer);

    return {
      mode: "elevenlabs",
      cached: false,
      audioBase64: buffer.toString("base64"),
      mimeType: "audio/mpeg",
      fallbackReason: null,
    };
  } catch {
    return {
      mode: "demo_fallback",
      cached: false,
      audioBase64: null,
      mimeType: null,
      fallbackReason:
        "Network or ElevenLabs service error encountered. Demo fallback activated.",
    };
  }
}
