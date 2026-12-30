import { SEED_FIELD_NOTES } from "../src/data/seed-notes";
import type { FieldNote } from "../src/data/types";

export interface NotesEnv {
  NOTES_DB?: D1Database;
  NOTES_PASSCODE?: string;
  ADMIN_KEY?: string;
}

const MAX_BRAND_LEN = 40;
const MAX_MODEL_ID_LEN = 60;
const MAX_MODEL_NAME_LEN = 80;
const MAX_SYMPTOM_ID_LEN = 60;
const MAX_SYMPTOM_LABEL_LEN = 120;
const MAX_FINDING_LEN = 1200;
const MAX_AUTHOR_LEN = 60;

// Simple sliding-window rate limit: max 12 writes per 10 minutes per IP
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 12;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  // Strip ASCII control chars except newline/tab, collapse excessive whitespace
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      out += raw[i];
    }
  }
  return out.trim().slice(0, maxLen);
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

async function ensureSchema(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS field_notes (
        id TEXT PRIMARY KEY,
        brand_id TEXT NOT NULL,
        model_id TEXT,
        model_name TEXT,
        symptom_id TEXT NOT NULL,
        symptom_label TEXT NOT NULL,
        finding TEXT NOT NULL,
        author TEXT NOT NULL,
        created_at TEXT NOT NULL,
        deleted INTEGER NOT NULL DEFAULT 0
      )`,
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS rate_limits (
        ip TEXT PRIMARY KEY,
        window_start INTEGER NOT NULL,
        count INTEGER NOT NULL
      )`,
    )
    .run();
}

async function checkRateLimit(db: D1Database, ip: string): Promise<boolean> {
  const now = Date.now();
  const row = await db
    .prepare("SELECT window_start, count FROM rate_limits WHERE ip = ?")
    .bind(ip)
    .first<{ window_start: number; count: number }>();

  if (!row || now - row.window_start > RATE_WINDOW_MS) {
    await db
      .prepare("INSERT OR REPLACE INTO rate_limits (ip, window_start, count) VALUES (?, ?, 1)")
      .bind(ip, now)
      .run();
    return true;
  }

  if (row.count >= RATE_MAX_REQUESTS) {
    return false;
  }

  await db
    .prepare("UPDATE rate_limits SET count = count + 1 WHERE ip = ?")
    .bind(ip)
    .run();
  return true;
}

function getClientIp(request: Request): string {
  return (
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "local"
  );
}

function checkAdmin(request: Request, env: NotesEnv): Response | null {
  const secrets = [env.NOTES_PASSCODE, env.ADMIN_KEY]
    .map((v) => v?.trim() ?? "")
    .filter((v) => v.length > 0);
  if (secrets.length === 0) {
    return json({ error: "Deleting field notes is disabled." }, 403);
  }
  const auth = request.headers.get("Authorization") ?? "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  const supplied = (
    request.headers.get("X-Admin-Key") ?? request.headers.get("X-Notes-Passcode") ?? bearer ?? ""
  ).trim();
  let matched = false;
  for (const secret of secrets) {
    if (supplied && timingSafeEqual(supplied, secret)) matched = true;
  }
  if (!matched) {
    return json({ error: "Admin authorization required." }, 403);
  }
  return null;
}

export async function handleNotesRequest(request: Request, env: NotesEnv): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  // GET /api/notes — public read
  if (method === "GET" && (url.pathname === "/api/notes" || url.pathname === "/api/notes/")) {
    if (!env.NOTES_DB) {
      return json({ notes: SEED_FIELD_NOTES, source: "seed-only" });
    }
    try {
      await ensureSchema(env.NOTES_DB);
      const { results } = await env.NOTES_DB.prepare(
        `SELECT id, brand_id, model_id, model_name, symptom_id, symptom_label, finding, author, created_at
         FROM field_notes
         WHERE deleted = 0
         ORDER BY created_at DESC
         LIMIT 200`,
      ).all<{
        id: string;
        brand_id: string;
        model_id: string | null;
        model_name: string | null;
        symptom_id: string;
        symptom_label: string;
        finding: string;
        author: string;
        created_at: string;
      }>();

      const dbNotes: FieldNote[] = (results ?? []).map((r) => ({
        id: r.id,
        brandId: r.brand_id,
        modelId: r.model_id,
        modelName: r.model_name,
        symptomId: r.symptom_id,
        symptomLabel: r.symptom_label,
        finding: r.finding,
        author: r.author,
        createdAt: r.created_at,
      }));

      const all = [...dbNotes, ...SEED_FIELD_NOTES].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      return json({ notes: all, source: "d1" });
    } catch {
      return json({ notes: SEED_FIELD_NOTES, source: "seed-only" });
    }
  }

  // POST /api/notes — public create
  if (method === "POST" && (url.pathname === "/api/notes" || url.pathname === "/api/notes/")) {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: "Invalid JSON body." }, 400);
    }

    if (!env.NOTES_DB) {
      return json({ error: "Field Notes database (NOTES_DB) is not bound yet." }, 503);
    }

    await ensureSchema(env.NOTES_DB);

    const allowed = await checkRateLimit(env.NOTES_DB, getClientIp(request));
    if (!allowed) {
      return json({ error: "Too many notes submitted. Please wait a few minutes and try again." }, 429);
    }

    const brandId = cleanText(body.brandId, MAX_BRAND_LEN).toLowerCase();
    const modelIdRaw = cleanText(body.modelId, MAX_MODEL_ID_LEN);
    const modelId = modelIdRaw ? modelIdRaw : null;
    const modelNameRaw = cleanText(body.modelName, MAX_MODEL_NAME_LEN);
    const modelName = modelNameRaw ? modelNameRaw : null;
    const symptomId = cleanText(body.symptomId, MAX_SYMPTOM_ID_LEN).toLowerCase();
    const symptomLabel = cleanText(body.symptomLabel, MAX_SYMPTOM_LABEL_LEN);
    const finding = cleanText(body.finding, MAX_FINDING_LEN);
    const author = cleanText(body.author, MAX_AUTHOR_LEN) || "EGS Tech";

    if (!brandId || !/^[a-z0-9-]+$/.test(brandId)) {
      return json({ error: "Valid brandId is required." }, 400);
    }
    if (!symptomId || !/^[a-z0-9-]+$/.test(symptomId)) {
      return json({ error: "Valid symptomId is required." }, 400);
    }
    if (symptomLabel.length < 2) {
      return json({ error: "Symptom description must be at least 2 characters." }, 400);
    }
    if (finding.length < 5) {
      return json({ error: "Please enter at least 5 characters describing what was found or what fixed it." }, 400);
    }

    // Use server timestamp (or valid recent client timestamp for offline sync)
    let createdAt = new Date().toISOString();
    if (typeof body.createdAt === "string") {
      const parsed = Date.parse(body.createdAt);
      const now = Date.now();
      if (!Number.isNaN(parsed) && Math.abs(now - parsed) < 30 * 24 * 60 * 60 * 1000) {
        createdAt = new Date(parsed).toISOString();
      }
    }

    const id = `note-${crypto.randomUUID()}`;
    await env.NOTES_DB.prepare(
      `INSERT INTO field_notes (id, brand_id, model_id, model_name, symptom_id, symptom_label, finding, author, created_at, deleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    )
      .bind(id, brandId, modelId, modelName, symptomId, symptomLabel, finding, author, createdAt)
      .run();

    const note: FieldNote = {
      id,
      brandId,
      modelId,
      modelName,
      symptomId,
      symptomLabel,
      finding,
      author,
      createdAt,
    };

    return json({ note }, 201);
  }

  // DELETE /api/notes/:id — admin-only cleanup, not exposed in the UI
  if (method === "DELETE" && url.pathname.startsWith("/api/notes/")) {
    const noteId = decodeURIComponent(url.pathname.slice("/api/notes/".length)).trim();
    if (!noteId) {
      return json({ error: "Note ID is required." }, 400);
    }

    const authErr = checkAdmin(request, env);
    if (authErr) return authErr;

    if (SEED_FIELD_NOTES.some((s) => s.id === noteId)) {
      return json({ error: "Built-in EGS seed notes cannot be deleted from the app." }, 403);
    }

    if (!env.NOTES_DB) {
      return json({ error: "Field Notes database (NOTES_DB) is not bound yet." }, 503);
    }

    await ensureSchema(env.NOTES_DB);
    const allowed = await checkRateLimit(env.NOTES_DB, getClientIp(request));
    if (!allowed) {
      return json({ error: "Too many requests. Please wait a few minutes." }, 429);
    }

    const result = await env.NOTES_DB.prepare(
      "UPDATE field_notes SET deleted = 1 WHERE id = ? AND deleted = 0",
    )
      .bind(noteId)
      .run();

    const changed = result.meta?.changes ?? 0;
    if (changed === 0) {
      return json({ error: "Note not found." }, 404);
    }

    return json({ deleted: true, id: noteId });
  }

  return json({ error: "Not found." }, 404);
}
