import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  ALL_MODELS,
  BRANDS,
  DIAGNOSIS_SYMPTOMS,
  SEED_FIELD_NOTES,
} from "../data";
import {
  convertLoadToBtuHr,
  filterModels,
  findCrossReferences,
  findRegulatorCandidates,
} from "./regulators";

describe("RegRight Data Schema", () => {
  it("covers all 9 required brands in priority order with Norgas first", () => {
    assert.equal(BRANDS.length, 9);
    assert.equal(BRANDS[0]!.id, "norgas");
    assert.equal(BRANDS[1]!.id, "maxitrol");
    const ids = new Set(BRANDS.map((b) => b.id));
    for (const req of [
      "norgas",
      "maxitrol",
      "mec",
      "rego",
      "fisher",
      "cavagna",
      "pietro-fiorentini",
      "belgas",
      "elster",
    ]) {
      assert.ok(ids.has(req), `Missing brand ${req}`);
    }
    assert.ok(
      !ids.has("east-bay-utilities"),
      "Should not include unverified East Bay Utilities",
    );
  });

  it("only uses local EGS photos and no longer stores regulator drawing data", () => {
    for (const m of ALL_MODELS) {
      assert.equal("svgFamily" in m, false, m.id);
      assert.equal("svgAccent" in m, false, m.id);
      for (const photo of m.photos ?? []) {
        const prefix = "/photos/" + m.id + "/";
        assert.ok(
          photo.src.startsWith(prefix),
          "Invalid photo path on " + m.id + ": " + photo.src,
        );
        const filename = photo.src.slice(prefix.length);
        assert.ok(
          filename.length > 0 && !filename.includes(".."),
          "Invalid photo filename on " + m.id,
        );
        assert.ok(
          photo.alt.trim().length > 0,
          "Missing photo alt text on " + m.id,
        );
        assert.ok(
          existsSync(
            resolve("public", "photos", m.id, decodeURIComponent(filename)),
          ),
          "Missing photo file: " + photo.src,
        );
      }
    }
  });

  it("ensures every model has required fields and valid HTTPS sourceUrl & catalogUrl", () => {
    assert.ok(
      ALL_MODELS.length >= 35,
      `Expected >= 35 models, got ${ALL_MODELS.length}`,
    );
    const seenIds = new Set<string>();
    for (const m of ALL_MODELS) {
      assert.ok(!seenIds.has(m.id), `Duplicate model id: ${m.id}`);
      seenIds.add(m.id);
      assert.ok(m.name.trim().length > 0, `Empty name on ${m.id}`);
      assert.ok(m.brandName.trim().length > 0, `Empty brandName on ${m.id}`);
      assert.ok(m.summary.trim().length > 10, `Short summary on ${m.id}`);
      assert.ok(
        m.sourceUrl.startsWith("https://"),
        `Invalid sourceUrl on ${m.id}: ${m.sourceUrl}`,
      );
      assert.ok(
        m.catalogUrl.startsWith("https://"),
        `Invalid catalogUrl on ${m.id}: ${m.catalogUrl}`,
      );
      assert.ok(m.springs.length > 0, `No springs on ${m.id}`);
      assert.ok(m.orifices.length > 0, `No orifices on ${m.id}`);
      assert.ok(m.gasTypes.length > 0, `No gasTypes on ${m.id}`);
      assert.ok(m.stages.length > 0, `No stages on ${m.id}`);
      assert.ok(m.connections.trim().length > 0, `No connections on ${m.id}`);
      assert.ok(m.ventSize.trim().length > 0, `No ventSize on ${m.id}`);
    }
  });

  it("includes Chris's Maxitrol surging seed note linked to the surging symptom", () => {
    const surging = DIAGNOSIS_SYMPTOMS.find((s) => s.id === "surging");
    assert.ok(surging, "Surging symptom must exist in Field Diagnosis");
    const seed = SEED_FIELD_NOTES.find(
      (n) => n.brandId === "maxitrol" && n.symptomId === "surging",
    );
    assert.ok(seed, "Chris's Maxitrol surging seed note must exist");
    assert.equal(seed.author, "Chris (EGS)");
    assert.match(seed.finding, /leak limiter/i);
  });
});

describe("Search & Filter", () => {
  it("finds Norgas NGR02 by part number and spring color", () => {
    const byPart = filterModels(ALL_MODELS, { query: "S02A" });
    assert.ok(byPart.some((m) => m.id === "norgas-ngr02"));

    const byColor = filterModels(ALL_MODELS, {
      brandId: "norgas",
      query: "Green",
    });
    assert.ok(byColor.some((m) => m.id === "norgas-ngr02"));
  });

  it("filters by gas type, stage, and inlet pressure", () => {
    const lpFirst = filterModels(ALL_MODELS, {
      gasType: "LP",
      stage: "first-stage",
      inletPsig: 100,
    });
    assert.ok(lpFirst.length >= 4);
    assert.ok(
      lpFirst.every(
        (m) => m.gasTypes.includes("LP") && m.stages.includes("first-stage"),
      ),
    );
  });
});

describe("Cross-Reference Engine", () => {
  it("returns comparable models from OTHER brands for Norgas NGR02", () => {
    const ngr02 = ALL_MODELS.find((m) => m.id === "norgas-ngr02")!;
    const refs = findCrossReferences(ngr02);
    assert.ok(refs.length >= 3);
    assert.ok(refs.every((r) => r.model.brandId !== "norgas"));
    const brandIds = new Set(refs.map((r) => r.model.brandId));
    assert.ok(
      brandIds.has("fisher") ||
        brandIds.has("belgas") ||
        brandIds.has("elster"),
    );
  });

  it("cross-references RegO LV4403B to other LP second-stage models", () => {
    const lv4403b = ALL_MODELS.find((m) => m.id === "rego-lv4403b")!;
    const refs = findCrossReferences(lv4403b);
    assert.ok(refs.length >= 2);
    assert.ok(
      refs.every(
        (r) => r.model.gasTypes.includes("LP") && r.model.brandId !== "rego",
      ),
    );
  });
});

describe("Find-a-Regulator Helper", () => {
  it("converts CFH to BTU/hr properly for NG and LP", () => {
    assert.equal(convertLoadToBtuHr(500, "cfh", "NG"), 500000);
    assert.equal(convertLoadToBtuHr(500, "cfh", "LP"), 1250000);
  });

  it("returns Norgas candidates first with matching springs and valid orifices", () => {
    const candidates = findRegulatorCandidates({
      gasType: "NG",
      inletPsig: 5,
      outletValue: 7,
      outletUnit: "wc",
      loadValue: 600000,
      loadUnit: "btuhr",
    });
    assert.ok(candidates.length >= 3);
    assert.equal(candidates[0]!.model.brandId, "norgas");
    for (const c of candidates) {
      assert.ok(c.matchingSprings.length > 0);
      assert.ok(c.validOrifices.every((o) => o.maxInletPsig >= 5));
    }
  });
});
