import fs from "fs";
import os from "os";
import path from "path";
import type { AppNotification } from "@/types/munshi";
import { createInitialDemoDatabase, type MunshiDatabase } from "./demoSeed";

const RUNTIME_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "munshi-ji-runtime")
  : path.join(process.cwd(), "data", "runtime");
const DB_FILE = path.join(RUNTIME_DIR, "munshi-db.json");

function ensureDbFile(): void {
  if (!fs.existsSync(RUNTIME_DIR)) {
    fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialDemoDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf-8");
  }
}

export function readDatabase(): MunshiDatabase {
  ensureDbFile();
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  const parsed = JSON.parse(raw) as Partial<MunshiDatabase>;

  // Ensure smooth upgrade if an older runtime JSON exists on disk
  if (!parsed.notifications || !parsed.privateAgreements?.[0]?.versionHistory) {
    const fresh = createInitialDemoDatabase();
    writeDatabase(fresh);
    return fresh;
  }

  return parsed as MunshiDatabase;
}

export function writeDatabase(db: MunshiDatabase): void {
  ensureDbFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export function resetDatabase(): MunshiDatabase {
  const seed = createInitialDemoDatabase();
  writeDatabase(seed);
  return seed;
}

export function getValidPersonaId(
  db: MunshiDatabase,
  requestedId?: string | null
): string {
  if (requestedId && db.personas.some((p) => p.id === requestedId)) {
    return requestedId;
  }
  return db.personas[0]?.id ?? "raju";
}

export function ensureUserRecords(db: MunshiDatabase, userId: string): void {
  const now = new Date().toISOString();
  if (!db.creditProfiles[userId]) {
    db.creditProfiles[userId] = {
      id: `cp-${userId}`,
      userId,
      sourceType: "user_entered",
      officialScore: null,
      utilisationPct: null,
      activeAccountsCount: 0,
      onTimePaymentStatus: "No formal credit file yet",
      outstandingDuesInr: 0,
      accounts: [],
      discrepancies: [],
      updatedAt: now,
    };
  }
  if (!db.creditStartProgress[userId]) {
    db.creditStartProgress[userId] = {
      completedStepIds: [],
      updatedAt: now,
    };
  }
  if (!db.cibilAnalysis[userId]) {
    db.cibilAnalysis[userId] = {
      consentGranted: false,
      consentGrantedAt: null,
      lastAnalyzedSource: null,
      lastFileName: null,
      findings: [],
      discrepancies: [],
      paymentReminderEnabled: false,
    };
  }
  if (!db.kundaliSharing[userId]) {
    db.kundaliSharing[userId] = {
      shareOfficialSummary: false,
      sharePrivateSummary: false,
    };
  }
}

export function pushNotification(
  db: MunshiDatabase,
  input: Omit<AppNotification, "id" | "read" | "createdAt">
): void {
  db.notifications.unshift({
    ...input,
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
}
