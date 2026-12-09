import fs from "fs";
import os from "os";
import path from "path";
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
  return JSON.parse(raw) as MunshiDatabase;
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
