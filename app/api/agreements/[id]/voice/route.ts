import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";
import { buildAgreementScript } from "@/services/elevenlabs/scriptBuilder";
import { validateVoiceScriptAccuracy } from "@/services/elevenlabs/accuracyValidator";
import {
  getSupportedLanguageStatuses,
  synthesizeWithElevenLabsOrFallback,
} from "@/services/elevenlabs/elevenlabsClient";

const VoiceRequestSchema = z.object({
  language: z.enum(["en", "hi", "mr"]),
  clauseKey: z.enum([
    "full",
    "principal_interest",
    "schedule",
    "obligations_late",
  ]),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDatabase();
  const activeId = getValidPersonaId(
    db,
    req.cookies.get("munshi_persona")?.value
  );
  const agreement = db.privateAgreements.find((a) => a.id === id);

  if (!agreement) {
    return NextResponse.json(
      { error: "Agreement not found." },
      { status: 404 }
    );
  }

  if (
    activeId !== agreement.borrowerId &&
    activeId !== agreement.lenderOrSponsorId
  ) {
    return NextResponse.json(
      { error: "Access denied for agreement voice metadata." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    languages: getSupportedLanguageStatuses(),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = VoiceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid language or clause selection." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const activeId = getValidPersonaId(
      db,
      req.cookies.get("munshi_persona")?.value
    );
    const actor = db.personas.find((p) => p.id === activeId)!;
    const agreement = db.privateAgreements.find((a) => a.id === id);

    if (!agreement) {
      return NextResponse.json(
        { error: "Agreement not found." },
        { status: 404 }
      );
    }

    if (
      activeId !== agreement.borrowerId &&
      activeId !== agreement.lenderOrSponsorId
    ) {
      return NextResponse.json(
        { error: "You do not have permission to generate voice for this agreement." },
        { status: 403 }
      );
    }

    const built = buildAgreementScript(
      agreement,
      parsed.data.language,
      parsed.data.clauseKey
    );
    const accuracy = validateVoiceScriptAccuracy(
      agreement,
      parsed.data.clauseKey,
      built.scriptText
    );

    if (!accuracy.passed) {
      return NextResponse.json(
        {
          error: "Accuracy safeguard failed before synthesis.",
          issues: accuracy.issues,
        },
        { status: 422 }
      );
    }

    const synth = await synthesizeWithElevenLabsOrFallback({
      agreementId: agreement.id,
      versionNumber: agreement.currentVersion.versionNumber,
      language: parsed.data.language,
      clauseKey: parsed.data.clauseKey,
      scriptText: built.scriptText,
    });

    db.auditLogs.push({
      id: `audit-${Date.now()}`,
      actorName: actor.fullName,
      entityType: "agreement_voice",
      entityId: agreement.id,
      action:
        synth.mode === "elevenlabs"
          ? "elevenlabs_audio_served"
          : "demo_fallback_served",
      summary: `Generated ${parsed.data.language.toUpperCase()} explanation (${parsed.data.clauseKey}) in ${synth.mode} mode.`,
      createdAt: new Date().toISOString(),
    });
    writeDatabase(db);

    return NextResponse.json({
      mode: synth.mode,
      cached: synth.cached,
      language: parsed.data.language,
      clauseKey: parsed.data.clauseKey,
      scriptText: built.scriptText,
      flaggedAmbiguities: built.flaggedAmbiguities,
      accuracy,
      audioBase64: synth.audioBase64,
      mimeType: synth.mimeType,
      fallbackReason: synth.fallbackReason,
      languages: getSupportedLanguageStatuses(),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate voice explanation." },
      { status: 500 }
    );
  }
}
