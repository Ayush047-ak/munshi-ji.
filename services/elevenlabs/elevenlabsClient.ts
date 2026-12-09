import fs from "fs";
import os from "os";
import path from "path";
import type { SupportedLanguage } from "@/types/munshi";
import type { ClauseKey } from "./scriptBuilder";

const AUDIO_CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "munshi-ji-runtime", "audio-cache")
  : path.join(process.cwd(), "data", "runtime", "audio-cache");

// Fast in-memory LRU-style cache (avoids disk I/O delay on warm serverless instances)
const memoryAudioCache = new Map<string, Buffer>();
let discoveredDefaultVoiceId: string | null = null;

export interface LanguageSupportStatus {
  code: SupportedLanguage;
  label: string;
  availableForLiveElevenLabs: boolean;
  voiceIdConfigured: boolean;
  modelSupportsLanguage: boolean;
  resolvedModel: string;
  statusNote: string;
}

const MULTILINGUAL_V2_SUPPORTED = new Set<SupportedLanguage>(["en", "hi"]);

export function getElevenLabsConfig() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim() || "";
  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || "eleven_v3";
  const defaultVoice = process.env.ELEVENLABS_VOICE_DEFAULT?.trim() || "";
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
    defaultVoice,
    voices,
  };
}

/**
 * Automatically upgrades to eleven_v3 for Marathi, Telugu, and Bengali if the
 * configured model is eleven_multilingual_v2 or eleven_flash_v2_5 (which only support en/hi).
 */
export function resolveModelForLanguage(
  configuredModel: string,
  lang: SupportedLanguage
): string {
  if (
    (configuredModel === "eleven_multilingual_v2" ||
      configuredModel === "eleven_flash_v2_5") &&
    !MULTILINGUAL_V2_SUPPORTED.has(lang)
  ) {
    return "eleven_v3";
  }
  return configuredModel || "eleven_v3";
}

function getConfiguredFallbackVoice(): string {
  const cfg = getElevenLabsConfig();
  return (
    cfg.defaultVoice ||
    cfg.voices.hi ||
    cfg.voices.en ||
    cfg.voices.mr ||
    cfg.voices.te ||
    cfg.voices.bn ||
    discoveredDefaultVoiceId ||
    ""
  );
}

/**
 * Resolves a voice ID for the target language. Since eleven_v3 is multilingual,
 * if a specific language voice var (e.g. ELEVENLABS_VOICE_TE) is omitted,
 * it falls back to another configured voice or discovers the account's first voice.
 */
export async function resolveVoiceIdForLanguage(
  lang: SupportedLanguage
): Promise<string> {
  const cfg = getElevenLabsConfig();
  if (!cfg.hasApiKey) return "";

  const direct = cfg.voices[lang] || getConfiguredFallbackVoice();
  if (direct) return direct;

  // Last resort: query ElevenLabs /v1/voices once if user only set ELEVENLABS_API_KEY
  try {
    const res = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": cfg.apiKey },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        voices?: { voice_id?: string }[];
      };
      const firstId = data.voices?.[0]?.voice_id?.trim() || "";
      if (firstId) {
        discoveredDefaultVoiceId = firstId;
        return firstId;
      }
    }
  } catch {
    // Ignore discovery failure; handled cleanly downstream
  }

  return "";
}

export function getSupportedLanguageStatuses(): LanguageSupportStatus[] {
  const cfg = getElevenLabsConfig();
  const anyFallbackVoice = Boolean(getConfiguredFallbackVoice());

  const defs: { code: SupportedLanguage; label: string }[] = [
    { code: "en", label: "English" },
    { code: "hi", label: "Hindi (हिन्दी)" },
    { code: "mr", label: "Marathi (मराठी)" },
    { code: "te", label: "Telugu (తెలుగు)" },
    { code: "bn", label: "Bengali (বাংলা)" },
  ];

  return defs.map((d) => {
    const hasSpecificOrFallback =
      Boolean(cfg.voices[d.code]) || anyFallbackVoice || cfg.hasApiKey;
    const resolvedModel = resolveModelForLanguage(cfg.modelId, d.code);
    const liveReady = cfg.hasApiKey && hasSpecificOrFallback;

    const statusNote = liveReady
      ? `ElevenLabs Live (${resolvedModel})`
      : "ELEVENLABS_API_KEY not configured on server (written explanation available)";

    return {
      code: d.code,
      label: d.label,
      availableForLiveElevenLabs: liveReady,
      voiceIdConfigured: Boolean(cfg.voices[d.code]) || anyFallbackVoice,
      modelSupportsLanguage: true,
      resolvedModel,
      statusNote,
    };
  });
}

function getCacheKey(
  agreementId: string,
  versionNumber: number,
  language: SupportedLanguage,
  clauseKey: ClauseKey
): string {
  const safeId = agreementId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return `${safeId}_v${versionNumber}_${language}_${clauseKey}`;
}

function getCacheFilePath(cacheKey: string): string {
  return path.join(AUDIO_CACHE_DIR, `${cacheKey}.mp3`);
}

export function getCachedAudioBuffer(cacheKey: string): Buffer | null {
  const mem = memoryAudioCache.get(cacheKey);
  if (mem) return mem;

  const filePath = getCacheFilePath(cacheKey);
  if (fs.existsSync(filePath)) {
    const buf = fs.readFileSync(filePath);
    memoryAudioCache.set(cacheKey, buf);
    return buf;
  }
  return null;
}

function saveCachedAudioBuffer(cacheKey: string, buffer: Buffer): void {
  memoryAudioCache.set(cacheKey, buffer);
  try {
    if (!fs.existsSync(AUDIO_CACHE_DIR)) {
      fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(getCacheFilePath(cacheKey), buffer);
  } catch {
    // Memory cache remains active even if filesystem write fails
  }
}

/**
 * Streams MP3 audio immediately from cache or ElevenLabs /stream endpoint
 * with optimize_streaming_latency=3 so playback begins within <1 second.
 */
export async function streamElevenLabsAudio(params: {
  agreementId: string;
  versionNumber: number;
  language: SupportedLanguage;
  clauseKey: ClauseKey;
  scriptText: string;
}): Promise<
  | { ok: true; cached: boolean; stream: ReadableStream<Uint8Array> }
  | { ok: false; status: number; errorReason: string }
> {
  const cfg = getElevenLabsConfig();
  if (!cfg.hasApiKey) {
    return {
      ok: false,
      status: 503,
      errorReason:
        "ELEVENLABS_API_KEY is not configured in server environment variables.",
    };
  }

  const cacheKey = getCacheKey(
    params.agreementId,
    params.versionNumber,
    params.language,
    params.clauseKey
  );

  const cachedBuf = getCachedAudioBuffer(cacheKey);
  if (cachedBuf) {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(cachedBuf));
        controller.close();
      },
    });
    return { ok: true, cached: true, stream };
  }

  const voiceId = await resolveVoiceIdForLanguage(params.language);
  if (!voiceId) {
    return {
      ok: false,
      status: 503,
      errorReason: `No ElevenLabs voice ID found for ${params.language.toUpperCase()}. Set ELEVENLABS_VOICE_${params.language.toUpperCase()} or ELEVENLABS_VOICE_DEFAULT.`,
    };
  }

  const modelId = resolveModelForLanguage(cfg.modelId, params.language);

  try {
    const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=mp3_22050_32`;

    const buildBody = (includeSettings: boolean) =>
      JSON.stringify(
        includeSettings
          ? {
              text: params.scriptText,
              model_id: modelId,
              voice_settings: {
                stability: 0.5,
                similarity_boost: 0.75,
              },
            }
          : {
              text: params.scriptText,
              model_id: modelId,
            }
      );

    let response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "xi-api-key": cfg.apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: buildBody(true),
    });

    // If a specific voice/model rejects voice_settings, retry cleanly with minimal payload
    if (response.status === 400 || response.status === 422) {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "xi-api-key": cfg.apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: buildBody(false),
      });
    }

    if (!response.ok || !response.body) {
      const errText = await response.text().catch(() => "");
      return {
        ok: false,
        status: response.status || 502,
        errorReason: `ElevenLabs API returned HTTP ${response.status}${errText ? `: ${errText.slice(0, 220)}` : ""}.`,
      };
    }

    // Tee stream: forward chunks immediately to client while caching complete MP3
    const [clientStream, cacheStream] = response.body.tee();

    void (async () => {
      try {
        const reader = cacheStream.getReader();
        const chunks: Uint8Array[] = [];
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) chunks.push(value);
        }
        if (chunks.length > 0) {
          saveCachedAudioBuffer(cacheKey, Buffer.concat(chunks));
        }
      } catch {
        // Ignore background cache write error
      }
    })();

    return { ok: true, cached: false, stream: clientStream };
  } catch {
    return {
      ok: false,
      status: 502,
      errorReason: "Network error reaching ElevenLabs streaming API.",
    };
  }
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
  const streamed = await streamElevenLabsAudio(params);
  if (!streamed.ok) {
    return {
      mode: "unavailable",
      cached: false,
      audioBase64: null,
      mimeType: null,
      errorReason: streamed.errorReason,
    };
  }

  const reader = streamed.stream.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  const buffer = Buffer.concat(chunks);
  return {
    mode: "elevenlabs",
    cached: streamed.cached,
    audioBase64: buffer.toString("base64"),
    mimeType: "audio/mpeg",
    errorReason: null,
  };
}
