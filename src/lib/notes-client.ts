import { SEED_FIELD_NOTES, type FieldNote, type RegulatorModel } from "../data";

const CACHE_KEY = "regright:field-notes-cache:v1";
const QUEUE_KEY = "regright:field-notes-queue:v1";

export interface QueuedNoteSubmission {
  localId: string;
  brandId: string;
  modelId: string | null;
  modelName: string | null;
  symptomId: string;
  symptomLabel: string;
  finding: string;
  author: string;
  createdAt: string;
  passcode: string;
}

export interface NewNoteInput {
  brandId: string;
  modelId: string | null;
  modelName: string | null;
  symptomId: string;
  symptomLabel: string;
  finding: string;
  author?: string;
  passcode: string;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getQueuedNotes(): QueuedNoteSubmission[] {
  return readJson<QueuedNoteSubmission[]>(QUEUE_KEY, []);
}

export function getCachedNotes(): FieldNote[] {
  const cached = readJson<FieldNote[]>(CACHE_KEY, []);
  return mergeNotes(cached, getQueuedNotes());
}

export function mergeNotes(remoteNotes: FieldNote[], queued: QueuedNoteSubmission[]): FieldNote[] {
  const byId = new Map<string, FieldNote>();
  for (const seed of SEED_FIELD_NOTES) {
    byId.set(seed.id, seed);
  }
  for (const n of remoteNotes) {
    byId.set(n.id, n);
  }
  for (const q of queued) {
    byId.set(q.localId, {
      id: q.localId,
      brandId: q.brandId,
      modelId: q.modelId,
      modelName: q.modelName,
      symptomId: q.symptomId,
      symptomLabel: q.symptomLabel,
      finding: q.finding,
      author: q.author || "EGS Tech",
      createdAt: q.createdAt,
      pendingSync: true,
    });
  }
  return [...byId.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function fetchSharedNotes(): Promise<{ notes: FieldNote[]; online: boolean }> {
  try {
    const res = await fetch("/api/notes", { headers: { Accept: "application/json" } });
    if (!res.ok) {
      return { notes: getCachedNotes(), online: false };
    }
    const data = (await res.json()) as { notes?: FieldNote[] };
    const remote = Array.isArray(data.notes) ? data.notes : [];
    writeJson(CACHE_KEY, remote);
    return { notes: mergeNotes(remote, getQueuedNotes()), online: true };
  } catch {
    return { notes: getCachedNotes(), online: false };
  }
}

export async function submitFieldNote(
  input: NewNoteInput,
): Promise<{ status: "saved" | "queued" | "error"; note?: FieldNote; error?: string }> {
  const payload = {
    brandId: input.brandId,
    modelId: input.modelId,
    modelName: input.modelName,
    symptomId: input.symptomId,
    symptomLabel: input.symptomLabel.trim(),
    finding: input.finding.trim(),
    author: (input.author ?? "").trim() || "EGS Tech",
    createdAt: new Date().toISOString(),
  };

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return enqueueOfflineNote(payload, input.passcode);
  }

  try {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Notes-Passcode": input.passcode,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as { note?: FieldNote; error?: string };

    if (res.ok && data.note) {
      const existing = readJson<FieldNote[]>(CACHE_KEY, []);
      writeJson(CACHE_KEY, [data.note, ...existing.filter((n) => n.id !== data.note!.id)]);
      return { status: "saved", note: data.note };
    }

    // Auth / validation / rate-limit errors should be shown to the tech, not silently queued
    if (res.status >= 400 && res.status < 500) {
      return { status: "error", error: data.error || `Could not save note (HTTP ${res.status}).` };
    }

    return { status: "error", error: data.error || "Server error saving note. Try again shortly." };
  } catch {
    // Network unreachable -> queue locally for automatic sync when signal returns
    return enqueueOfflineNote(payload, input.passcode);
  }
}

function enqueueOfflineNote(
  payload: Omit<QueuedNoteSubmission, "localId" | "passcode">,
  passcode: string,
): { status: "queued"; note: FieldNote } {
  const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const queued = getQueuedNotes();
  queued.push({ ...payload, localId, passcode });
  writeJson(QUEUE_KEY, queued);
  return {
    status: "queued",
    note: {
      id: localId,
      brandId: payload.brandId,
      modelId: payload.modelId,
      modelName: payload.modelName,
      symptomId: payload.symptomId,
      symptomLabel: payload.symptomLabel,
      finding: payload.finding,
      author: payload.author,
      createdAt: payload.createdAt,
      pendingSync: true,
    },
  };
}

export async function flushQueuedNotes(): Promise<{ synced: number; remaining: number }> {
  const queue = getQueuedNotes();
  if (queue.length === 0) return { synced: 0, remaining: 0 };

  const remaining: QueuedNoteSubmission[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Notes-Passcode": item.passcode,
        },
        body: JSON.stringify({
          brandId: item.brandId,
          modelId: item.modelId,
          modelName: item.modelName,
          symptomId: item.symptomId,
          symptomLabel: item.symptomLabel,
          finding: item.finding,
          author: item.author,
          createdAt: item.createdAt,
        }),
      });
      if (res.ok) {
        synced++;
      } else if (res.status === 401 || res.status === 400) {
        // Drop invalid/unauthorized queued item so it doesn't loop forever
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  writeJson(QUEUE_KEY, remaining);
  return { synced, remaining: remaining.length };
}

export async function deleteFieldNote(
  noteId: string,
  passcode: string,
): Promise<{ ok: boolean; error?: string }> {
  // If it's a local pending-sync note, remove straight from queue
  if (noteId.startsWith("local-")) {
    const remaining = getQueuedNotes().filter((q) => q.localId !== noteId);
    writeJson(QUEUE_KEY, remaining);
    return { ok: true };
  }

  try {
    const res = await fetch(`/api/notes/${encodeURIComponent(noteId)}`, {
      method: "DELETE",
      headers: {
        "X-Notes-Passcode": passcode,
      },
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: data.error || `Delete failed (HTTP ${res.status}).` };
    }
    const existing = readJson<FieldNote[]>(CACHE_KEY, []);
    writeJson(
      CACHE_KEY,
      existing.filter((n) => n.id !== noteId),
    );
    return { ok: true };
  } catch {
    return { ok: false, error: "You need an internet connection to remove a shared note." };
  }
}

export function getNotesForModel(notes: FieldNote[], model: RegulatorModel): FieldNote[] {
  return notes.filter(
    (n) => n.modelId === model.id || (n.modelId === null && n.brandId === model.brandId),
  );
}

export function getNotesForSymptom(notes: FieldNote[], symptomId: string): FieldNote[] {
  return notes.filter((n) => n.symptomId === symptomId);
}
