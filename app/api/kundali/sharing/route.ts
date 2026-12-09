import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  ensureUserRecords,
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const SharingSchema = z.object({
  shareOfficialSummary: z.boolean(),
  sharePrivateSummary: z.boolean(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = SharingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid sharing preferences." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const personaId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
    ensureUserRecords(db, personaId);
    db.kundaliSharing[personaId] = parsed.data;
    writeDatabase(db);

    return NextResponse.json({ kundaliSharing: parsed.data });
  } catch {
    return NextResponse.json(
      { error: "Failed to update sharing settings." },
      { status: 500 }
    );
  }
}
