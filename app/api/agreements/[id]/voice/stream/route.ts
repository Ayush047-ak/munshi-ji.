import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import { getValidPersonaId, readDatabase } from "@/lib/store/munshiStore";
import { buildAgreementScript } from "@/services/elevenlabs/scriptBuilder";
import { validateVoiceScriptAccuracy } from "@/services/elevenlabs/accuracyValidator";
import { streamElevenLabsAudio } from "@/services/elevenlabs/elevenlabsClient";

const QuerySchema = z.object({
  language: z.enum(["en", "hi", "mr", "te", "bn"]),
  clauseKey: z.enum([
    "full",
    "principal_interest",
    "schedule",
    "obligations_late",
  ]),
});

/**
 * Low-latency streaming MP3 endpoint for <audio src="..."> and background pre-warming.
 * Starts delivering first audio chunk immediately via ElevenLabs /stream.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const parsed = QuerySchema.safeParse({
    language: req.nextUrl.searchParams.get("language") || "en",
    clauseKey: req.nextUrl.searchParams.get("clauseKey") || "full",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid language or clause selection." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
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
      { error: "Access denied for agreement voice stream." },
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
      { error: "Accuracy safeguard failed.", issues: accuracy.issues },
      { status: 422 }
    );
  }

  const result = await streamElevenLabsAudio({
    agreementId: agreement.id,
    versionNumber: agreement.currentVersion.versionNumber,
    language: parsed.data.language,
    clauseKey: parsed.data.clauseKey,
    scriptText: built.scriptText,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.errorReason },
      { status: result.status }
    );
  }

  return new Response(result.stream, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, max-age=3600",
      "X-Munshi-Cache": result.cached ? "hit" : "stream",
    },
  });
}
