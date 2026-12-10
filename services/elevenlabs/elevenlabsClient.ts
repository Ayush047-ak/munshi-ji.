import fs from "fs";
import os from "os";
import path from "path";
import type { SupportedLanguage } from "@/types/munshi";
import type { ClauseKey } from "./scriptBuilder";

const AUDIO_CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "munshi-ji-runtime", "audio-cache")
  : path.join(process.cwd(), "data", "runtime", "audio-cache");

// Fast in-memory cache + live chunk broadcaster to avoid duplicate ElevenLabs calls
const memoryAudioCache = new Map<string, Buffer>();
let discoveredDefaultVoiceId: string | null = null;

interface ActiveStreamBroadcaster {
  chunks: Uint8Array[];
  done: boolean;
  error: string | null;
  status: number;
  listeners: Set<() => void>;
}

const activeStreams = new Map<string, ActiveStreamBroadcaster>();

export interface LanguageSupportStatus {
  code: SupportedLanguage;
  label: string;
  availableForLiveElevenLabs: boolean;
  voiceIdConfigured: boolean;
  modelSupportsLanguage: boolean;
  resolvedModel: string;
  statusNote: string;
}

const FLASH_SUPPORTED = new Set<SupportedLanguage>(["en", "hi"]);

export function getElevenLabsConfig() {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim() || "";
  const modelId = process.env.ELEVENLABS_MODEL_ID?.trim() || "";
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
 * Uses ultra-low-latency eleven_flash_v2_5 (~75ms) for English & Hindi, and
 * eleven_v3 for Marathi, Telugu, and Bengali (full regional script support).
 */
export function resolveModelForLanguage(
  configuredModel: string,
  lang: SupportedLanguage
): string {
  if (FLASH_SUPPORTED.has(lang)) {
    // Allow Flash v2.5 by default for <1s English & Hindi streaming unless overridden to another valid v2/v3 model
    if (
      !configuredModel ||
      configuredModel === "eleven_v3" ||
      configuredModel === "eleven_multilingual_v2"
    ) {
      return "eleven_flash_v2_5";
    }
    return configuredModel;
  }
  // Marathi, Telugu, and Bengali require eleven_v3
  return "eleven_v3";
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

export async function resolveVoiceIdForLanguage(
  lang: SupportedLanguage
): Promise<string> {
  const cfg = getElevenLabsConfig();
  if (!cfg.hasApiKey) return "";

  const direct = cfg.voices[lang] || getConfiguredFallbackVoice();
  if (direct) return direct;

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
    // Handled downstream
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
    // Memory cache stays active
  }
}

function createSubscriberStream(
  broadcaster: ActiveStreamBroadcaster
): ReadableStream<Uint8Array> {
  let cursor = 0;
  let notify: (() => void) | null = null;

  return new ReadableStream<Uint8Array>({
    start(controller) {
      const flush = () => {
        try {
          while (cursor < broadcaster.chunks.length) {
            controller.enqueue(broadcaster.chunks[cursor]);
            cursor++;
          }
          if (broadcaster.done) {
            if (notify) broadcaster.listeners.delete(notify);
            if (broadcaster.error) {
              controller.error(new Error(broadcaster.error));
            } else {
              controller.close();
            }
          }
        } catch {
          if (notify) broadcaster.listeners.delete(notify);
        }
      };

      notify = flush;
      broadcaster.listeners.add(flush);
      flush();
    },
    cancel() {
      if (notify) broadcaster.listeners.delete(notify);
    },
  });
}

/**
 * Streams MP3 audio immediately from cache, in-flight deduplicated stream,
 * or ElevenLabs /stream endpoint so playback begins as fast as possible.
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

  // 1. Instant hit from memory or disk cache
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

  // 2. Join in-flight ElevenLabs synthesis if background pre-warm already started it
  const existing = activeStreams.get(cacheKey);
  if (existing) {
    return {
      ok: true,
      cached: false,
      stream: createSubscriberStream(existing),
    };
  }

  const voiceId = await resolveVoiceIdForLanguage(params.language);
  if (!voiceId) {
    return {
      ok: false,
      status: 503,
      errorReason: `No ElevenLabs voice ID found for ${params.language.toUpperCase()}.`,
    };
  }

  const modelId = resolveModelForLanguage(cfg.modelId, params.language);
  const latencyParam =
    modelId === "eleven_flash_v2_5" || modelId === "eleven_multilingual_v2"
      ? "&optimize_streaming_latency=3"
      : "";
  const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=mp3_22050_32${latencyParam}`;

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

  try {
    let response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "xi-api-key": cfg.apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: buildBody(true),
    });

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

    const broadcaster: ActiveStreamBroadcaster = {
      chunks: [],
      done: false,
      error: null,
      status: 200,
      listeners: new Set(),
    };
    activeStreams.set(cacheKey, broadcaster);

    const reader = response.body.getReader();
    void (async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value && value.length > 0) {
            broadcaster.chunks.push(value);
            broadcaster.listeners.forEach((fn) => fn());
          }
        }
        if (broadcaster.chunks.length > 0) {
          saveCachedAudioBuffer(cacheKey, Buffer.concat(broadcaster.chunks));
        }
        broadcaster.done = true;
        broadcaster.listeners.forEach((fn) => fn());
      } catch {
        broadcaster.error = "Stream interrupted.";
        broadcaster.done = true;
        broadcaster.listeners.forEach((fn) => fn());
      } finally {
        activeStreams.delete(cacheKey);
      }
    })();

    return {
      ok: true,
      cached: false,
      stream: createSubscriberStream(broadcaster),
    };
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
