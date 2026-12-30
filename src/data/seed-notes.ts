import type { FieldNote } from "./types";

/**
 * Built-in EGS Field Notes shipped with RegRight.
 * Always kept clearly separate from manufacturer specs.
 */
export const SEED_FIELD_NOTES: FieldNote[] = [
  {
    id: "seed-maxitrol-surging",
    brandId: "maxitrol",
    modelId: null, // Applies across Maxitrol brand / leak-limiter models
    modelName: "All Maxitrol models (leak-limiter equipped)",
    symptomId: "surging",
    symptomLabel: "Surging / fluctuating outlet pressure",
    finding:
      "You can't get a steady flow out of it no matter how the venting is done. In EGS field experience, the surging starts once the leak limiter is removed.",
    author: "Chris (EGS)",
    createdAt: "2026-12-30T11:00:00.000Z",
    isSeed: true,
  },
];
