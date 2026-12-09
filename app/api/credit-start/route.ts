import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const ToggleStepSchema = z.object({
  stepId: z.string().min(1),
  completed: z.boolean(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ToggleStepSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checklist update payload." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const personaId = getValidPersonaId(
      db,
      req.cookies.get("munshi_persona")?.value
    );
    const current = db.creditStartProgress[personaId] ?? {
      completedStepIds: [],
      updatedAt: new Date().toISOString(),
    };

    const nextSet = new Set(current.completedStepIds);
    if (parsed.data.completed) {
      nextSet.add(parsed.data.stepId);
    } else {
      nextSet.delete(parsed.data.stepId);
    }

    const updated = {
      completedStepIds: Array.from(nextSet),
      updatedAt: new Date().toISOString(),
    };

    db.creditStartProgress[personaId] = updated;
    writeDatabase(db);

    return NextResponse.json({ creditStartProgress: updated });
  } catch {
    return NextResponse.json(
      { error: "Unable to update CreditStart checklist." },
      { status: 500 }
    );
  }
}
