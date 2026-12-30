import assert from "node:assert/strict";
import { it } from "node:test";
import { flushQueuedNotes, getQueuedNotes, submitFieldNote } from "./notes-client";

it("queues offline notes without credentials and migrates legacy queued notes", async () => {
  const store = new Map<string, string>();
  const g = globalThis as unknown as Record<string, unknown>;
  const originalFetch = globalThis.fetch;
  const originalNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let online = false;
  const sent: RequestInit[] = [];
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
      },
    },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { get onLine() { return online; } },
  });
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    sent.push(init ?? {});
    return new Response(JSON.stringify({ note: {} }), { status: 201 });
  }) as typeof fetch;

  try {
    const key = "regright:field-notes-queue:v1";
    store.set(key, JSON.stringify([{
      localId: "local-old",
      brandId: "norgas",
      modelId: "norgas-n5a",
      modelName: "Norgas N5A",
      symptomId: "other",
      symptomLabel: "Other",
      finding: "Legacy queued note.",
      author: "CS",
      createdAt: new Date().toISOString(),
      passcode: "old-secret",
    }]));
    const result = await submitFieldNote({
      brandId: "norgas",
      modelId: "norgas-ngr02",
      modelName: "Norgas NGR02",
      symptomId: "other",
      symptomLabel: "Other",
      finding: "New offline queued note.",
    });
    assert.equal(result.status, "queued");
    assert.equal(getQueuedNotes().length, 2);
    assert.ok(!store.get(key)!.includes("passcode"));
    assert.ok(!store.get(key)!.includes("old-secret"));

    online = true;
    const flushed = await flushQueuedNotes();
    assert.deepEqual(flushed, { synced: 2, remaining: 0 });
    assert.equal(sent.length, 2);
    for (const req of sent) {
      assert.ok(!JSON.stringify(req).toLowerCase().includes("passcode"));
    }
  } finally {
    globalThis.fetch = originalFetch;
    delete g.window;
    if (originalNav) Object.defineProperty(globalThis, "navigator", originalNav);
    else delete g.navigator;
  }
});
