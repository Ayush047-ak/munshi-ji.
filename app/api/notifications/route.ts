import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUserIdFromRequest } from "@/lib/auth/session";
import {
  getValidPersonaId,
  readDatabase,
  writeDatabase,
} from "@/lib/store/munshiStore";

const MarkReadSchema = z.object({
  notificationId: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const db = readDatabase();
  const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));
  const items = db.notifications.filter((n) => n.userId === activeId);
  return NextResponse.json({
    notifications: items,
    unreadCount: items.filter((n) => !n.read).length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = MarkReadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const db = readDatabase();
    const activeId = getValidPersonaId(db, getSessionUserIdFromRequest(req));

    for (const n of db.notifications) {
      if (n.userId !== activeId) continue;
      if (parsed.data.markAll || n.id === parsed.data.notificationId) {
        n.read = true;
      }
    }
    writeDatabase(db);

    const items = db.notifications.filter((n) => n.userId === activeId);
    return NextResponse.json({
      notifications: items,
      unreadCount: items.filter((n) => !n.read).length,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to update notifications." },
      { status: 500 }
    );
  }
}
