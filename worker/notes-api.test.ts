import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { handleNotesRequest } from "./notes-api";

interface StoredRow {
  id: string;
  brand_id: string;
  model_id: string | null;
  model_name: string | null;
  symptom_id: string;
  symptom_label: string;
  finding: string;
  author: string;
  created_at: string;
  deleted: number;
}

/** Minimal in-memory D1Database mock for testing notes-api.ts */
function createMockD1(): D1Database {
  const notes: StoredRow[] = [];
  const rateLimits = new Map<string, { window_start: number; count: number }>();

  const makeStmt = (sql: string, params: unknown[] = []) => ({
    bind(...args: unknown[]) {
      return makeStmt(sql, args);
    },
    async run() {
      if (sql.startsWith("CREATE TABLE")) {
        return { success: true, meta: { changes: 0 } };
      }
      if (sql.startsWith("INSERT OR REPLACE INTO rate_limits")) {
        rateLimits.set(String(params[0]), { window_start: Number(params[1]), count: 1 });
        return { success: true, meta: { changes: 1 } };
      }
      if (sql.startsWith("UPDATE rate_limits SET count = count + 1")) {
        const cur = rateLimits.get(String(params[0]));
        if (cur) cur.count++;
        return { success: true, meta: { changes: 1 } };
      }
      if (sql.startsWith("INSERT INTO field_notes")) {
        notes.push({
          id: String(params[0]),
          brand_id: String(params[1]),
          model_id: params[2] == null ? null : String(params[2]),
          model_name: params[3] == null ? null : String(params[3]),
          symptom_id: String(params[4]),
          symptom_label: String(params[5]),
          finding: String(params[6]),
          author: String(params[7]),
          created_at: String(params[8]),
          deleted: 0,
        });
        return { success: true, meta: { changes: 1 } };
      }
      if (sql.startsWith("UPDATE field_notes SET deleted = 1")) {
        const target = notes.find((n) => n.id === String(params[0]) && n.deleted === 0);
        if (target) {
          target.deleted = 1;
          return { success: true, meta: { changes: 1 } };
        }
        return { success: true, meta: { changes: 0 } };
      }
      return { success: true, meta: { changes: 0 } };
    },
    async first<T>() {
      if (sql.includes("FROM rate_limits")) {
        return (rateLimits.get(String(params[0])) ?? null) as T;
      }
      return null as T;
    },
    async all<T>() {
      if (sql.includes("FROM field_notes")) {
        const active = notes
          .filter((n) => n.deleted === 0)
          .sort((a, b) => b.created_at.localeCompare(a.created_at));
        return { results: active as unknown as T[], success: true, meta: {} };
      }
      return { results: [] as T[], success: true, meta: {} };
    },
  });

  return {
    prepare(sql: string) {
      return makeStmt(sql);
    },
  } as unknown as D1Database;
}

describe("Shared EGS Field Notes API", () => {
  it("allows anyone to GET /api/notes and includes Chris's Maxitrol seed note", async () => {
    const db = createMockD1();
    const res = await handleNotesRequest(new Request("https://example.com/api/notes"), {
      NOTES_DB: db,
      NOTES_PASSCODE: "egs-secret",
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { notes: { id: string; author: string }[] };
    assert.ok(data.notes.some((n) => n.id === "seed-maxitrol-surging" && n.author === "Chris (EGS)"));
  });

  it("creates a field note without a passcode (201) whether or not an admin secret is set", async () => {
    const payload = {
      brandId: "norgas",
      modelId: "norgas-ngr02",
      modelName: "Norgas NGR02",
      symptomId: "lockup-creep",
      symptomLabel: "High lockup / outlet pressure creep",
      finding: "Found Teflon tape shred on 3/8 brass orifice; cleaned and lockup held steady.",
      author: "CS",
    };

    for (const extra of [{}, { NOTES_PASSCODE: "admin-secret" }]) {
      const db = createMockD1();
      const res = await handleNotesRequest(
        new Request("https://example.com/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, finding: "x".repeat(1500), author: "y".repeat(100) }),
        }),
        { NOTES_DB: db, ...extra },
      );
      assert.equal(res.status, 201);
      const { note } = (await res.json()) as { note: { finding: string; author: string } };
      assert.equal(note.finding.length, 1200);
      assert.equal(note.author.length, 60);
    }
  });

  it("rejects invalid input with 400 when no passcode is sent", async () => {
    const db = createMockD1();
    const valid = {
      brandId: "norgas",
      modelId: "norgas-ngr02",
      symptomId: "surging",
      symptomLabel: "Surging",
      finding: "A valid finding for this test.",
    };
    for (const bad of [
      "{",
      JSON.stringify({ ...valid, brandId: "bad brand!" }),
      JSON.stringify({ ...valid, symptomId: "" }),
      JSON.stringify({ ...valid, symptomLabel: "x" }),
      JSON.stringify({ ...valid, finding: "hi" }),
    ]) {
      const res = await handleNotesRequest(
        new Request("https://example.com/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: bad,
        }),
        { NOTES_DB: db },
      );
      assert.equal(res.status, 400);
    }
    const list = await handleNotesRequest(new Request("https://example.com/api/notes"), { NOTES_DB: db });
    const data = (await list.json()) as { notes: unknown[] };
    assert.equal(data.notes.length, 1);
  });

  it("rate limits public POST requests per IP", async () => {
    const db = createMockD1();
    const post = (ip: string) =>
      handleNotesRequest(
        new Request("https://example.com/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
          body: JSON.stringify({
            brandId: "norgas",
            modelId: "norgas-ngr02",
            symptomId: "surging",
            symptomLabel: "Surging",
            finding: "Rate limit test finding.",
          }),
        }),
        { NOTES_DB: db },
      );
    for (let i = 0; i < 12; i++) {
      assert.equal((await post("192.0.2.1")).status, 201);
    }
    assert.equal((await post("192.0.2.1")).status, 429);
    assert.equal((await post("192.0.2.2")).status, 201);
  });

  it("allows DELETE only with a matching configured admin secret", async () => {
    const db = createMockD1();
    const create = await handleNotesRequest(
      new Request("https://example.com/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: "norgas",
          modelId: "norgas-ngr02",
          symptomId: "other",
          symptomLabel: "Other",
          finding: "Admin delete test finding.",
        }),
      }),
      { NOTES_DB: db },
    );
    const { note } = (await create.json()) as { note: { id: string } };
    const del = (env: Record<string, unknown>, headers: Record<string, string> = {}) =>
      handleNotesRequest(
        new Request(`https://example.com/api/notes/${note.id}`, { method: "DELETE", headers }),
        { NOTES_DB: db, ...env },
      );

    assert.equal((await del({})).status, 403);
    assert.equal((await del({}, { "X-Admin-Key": "anything" })).status, 403);
    assert.equal((await del({ NOTES_PASSCODE: "  ", ADMIN_KEY: "" }, { "X-Notes-Passcode": "anything" })).status, 403);
    assert.equal((await del({ NOTES_PASSCODE: "admin-secret" })).status, 403);
    assert.equal((await del({ ADMIN_KEY: "admin-secret" }, { "X-Admin-Key": "wrong" })).status, 403);

    const list = await handleNotesRequest(new Request("https://example.com/api/notes"), { NOTES_DB: db });
    const data = (await list.json()) as { notes: { id: string }[] };
    assert.ok(data.notes.some((n) => n.id === note.id));

    assert.equal((await del({ ADMIN_KEY: "admin-secret" }, { "X-Admin-Key": "admin-secret" })).status, 200);
  });

  it("validates required fields and creates, lists, and deletes a field note", async () => {
    const db = createMockD1();
    const env = { NOTES_DB: db, NOTES_PASSCODE: "egs-2026" };

    // Too-short finding -> 400
    const badRes = await handleNotesRequest(
      new Request("https://example.com/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: "norgas",
          symptomId: "surging",
          symptomLabel: "Surging",
          finding: "hi",
        }),
      }),
      env,
    );
    assert.equal(badRes.status, 400);

    // Valid POST -> 201
    const createRes = await handleNotesRequest(
      new Request("https://example.com/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: "norgas",
          modelId: "norgas-ngr02",
          modelName: "Norgas NGR02",
          symptomId: "low-outlet-droop",
          symptomLabel: "Low outlet pressure / heavy droop under load",
          finding: "Swapped 3/16 orifice up to 3/8 at 5 psig inlet; generator held 7 in. w.c.",
          author: "Chris",
        }),
      }),
      env,
    );
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { note: { id: string; author: string } };
    assert.ok(created.note.id.startsWith("note-"));
    assert.equal(created.note.author, "Chris");

    // GET lists the new note + seed note
    const listRes = await handleNotesRequest(new Request("https://example.com/api/notes"), env);
    const listData = (await listRes.json()) as { notes: { id: string }[] };
    assert.equal(listData.notes.length, 2);
    assert.ok(listData.notes.some((n) => n.id === created.note.id));

    // Seed note cannot be deleted (403)
    const delSeed = await handleNotesRequest(
      new Request("https://example.com/api/notes/seed-maxitrol-surging", {
        method: "DELETE",
        headers: { "X-Notes-Passcode": "egs-2026" },
      }),
      env,
    );
    assert.equal(delSeed.status, 403);

    // User note can be deleted (200)
    const delUser = await handleNotesRequest(
      new Request(`https://example.com/api/notes/${created.note.id}`, {
        method: "DELETE",
        headers: { "X-Notes-Passcode": "egs-2026" },
      }),
      env,
    );
    assert.equal(delUser.status, 200);

    // GET no longer returns deleted note
    const afterDel = await handleNotesRequest(new Request("https://example.com/api/notes"), env);
    const afterData = (await afterDel.json()) as { notes: { id: string }[] };
    assert.equal(afterData.notes.length, 1);
  });
});
