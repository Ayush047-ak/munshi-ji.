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
  modelSupportsLanguage: boolean;
  statusNote: string;
}

const MULTILINGUAL_V2_SUPPORTED = new Set<SupportedLanguage>(["en", "hi"]);

export function getElevenLabsConfig() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim() || "";
  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_v3";
  const voices: Record<SupportedLanguage, string> = {
    en: process.env.ELEVENLABS_VOICE_EN?.trim() || "",
    hi: process.env.ELEVENLABS_VOICE_HI?.trim() || "",
    mr: process.env.ELEVENLABS_VOICE_MR?.trim() || "",
    te: process.env.ELEVENLABS_VOICE_TE?.trim() || "",
    bn: process.env.ELEVENLABS_VOICE_BN?.trim() || "",
  };

  return {
    hasApiKey: Boolean(apiKey),
    apiKey,
    modelId,
    voices,
  };
}

function doesModelSupportLanguage(
  modelId: string,
  lang: SupportedLanguage
): boolean {
  if (modelId === "eleven_multilingual_v2" || modelId === "eleven_flash_v2_5") {
    return MULTILINGUAL_V2_SUPPORTED.has(lang);
  }
  // eleven_v3 (and newer multi-language models) supports en, hi, mr, te, bn
  return true;
}

/**
 * Reports exact server readiness for all 5 required languages without pretending
 * an unconfigured or unsupported language is live.
 */
export function getSupportedLanguageStatuses(): LanguageSupportStatus[] {
  const cfg = getElevenLabsConfig();

  const defs: { code: SupportedLanguage; label: string }[] = [
    { code: "en", label: "English" },
    { code: "hi", label: "Hindi (हिन्दी)" },
    { code: "mr", label: "Marathi (मराठी)" },
    { code: "te", label: "Telugu (తెలుగు)" },
    { code: "bn", label: "Bengali (বাংলা)" },
  ];

  return defs.map((d) => {
    const voiceConfigured = Boolean(cfg.voices[d.code]);
    const modelOk = doesModelSupportLanguage(cfg.modelId, d.code);
    const liveReady = cfg.hasApiKey && voiceConfigured && modelOk;

    let statusNote = `ELEVENLABS_API_KEY not configured on server (written explanation available)`;
    if (cfg.hasApiKey && !modelOk) {
      statusNote = `Configured model "${cfg.modelId}" does not support ${d.label}; set ELEVENLABS_MODEL_ID=eleven_v3.`;
    } else if (cfg.hasApiKey && !voiceConfigured) {
      statusNote = `ELEVENLABS_VOICE_${d.code.toUpperCase()} not configured on server.`;
    } else if (liveReady) {
      statusNote = `ElevenLabs Live (${cfg.modelId})`;
    }

    return {
      code: d.code,
      label: d.label,
      availableForLiveElevenLabs: liveReady,
      voiceIdConfigured: voiceConfigured,
      modelSupportsLanguage: modelOk,
      statusNote,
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

export async function synthesizeWithElevenLabsOrReportUnavailable(params: {
  agreementId: string;
  versionNumber: number;
  language: SupportedLanguage;
  clauseKey: ClauseKey;
  scriptText: string;
}): Promise<{
  mode: "elevenlabs" | "unavailable";
  cached: boolean;
  audioBase64: string | null;
  mimeType: string | null;
  errorReason: string | null;
}> {
  const cfg = getElevenLabsConfig();
  const voiceId = cfg.voices[params.language];

  if (!cfg.hasApiKey) {
    return {
      mode: "unavailable",
      cached: false,
      audioBase64: null,
      mimeType: null,
      errorReason:
        "ELEVENLABS_API_KEY is not configured in server environment variables. Review the verified written explanation below.",
    };
  }

  if (!doesModelSupportLanguage(cfg.modelId, params.language)) {
    return {
      mode: "unavailable",
      cached: false,
      audioBase64: null,
      mimeType: null,
      errorReason: `Model "${cfg.modelId}" does not support language "${params.language}". Use ELEVENLABS_MODEL_ID=eleven_v3 for Hindi, Marathi, Telugu, and Bengali.`,
    };
  }

  if (!voiceId) {
    return {
      mode: "unavailable",
      cached: false,
      audioBase64: null,
      mimeType: null,
      errorReason: `No ElevenLabs voice ID configured for ELEVENLABS_VOICE_${params.language.toUpperCase()}.`,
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
      errorReason: null,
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
        mode: "unavailable",
        cached: false,
        audioBase64: null,
        mimeType: null,
        errorReason: `ElevenLabs API returned HTTP ${response.status}. Audio was not generated; please review the written explanation and retry.`,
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
      errorReason: null,
    };
  } catch {
    return {
      mode: "unavailable",
      cached: false,
      audioBase64: null,
      mimeType: null,
      errorReason:
        "Network error reaching ElevenLabs API. Audio was not generated; review the written explanation or retry.",
    };
  }
}
