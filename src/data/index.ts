import { BELGAS_BRAND, BELGAS_MODELS } from "./belgas";
import { CAVAGNA_BRAND, CAVAGNA_MODELS } from "./cavagna";
import { ELSTER_BRAND, ELSTER_MODELS } from "./elster";
import { FISHER_BRAND, FISHER_MODELS } from "./fisher";
import { MAXITROL_BRAND, MAXITROL_MODELS } from "./maxitrol";
import { MEC_BRAND, MEC_MODELS } from "./mec";
import { NORGAS_BRAND, NORGAS_MODELS } from "./norgas";
import { PF_BRAND, PF_MODELS } from "./pietro-fiorentini";
import { REGO_BRAND, REGO_MODELS } from "./rego";
import type { BrandInfo, RegulatorModel } from "./types";

export * from "./types";
export { DIAGNOSIS_SYMPTOMS } from "./diagnosis";
export { SEED_FIELD_NOTES } from "./seed-notes";

export const BRANDS: BrandInfo[] = [
  NORGAS_BRAND,
  MAXITROL_BRAND,
  MEC_BRAND,
  REGO_BRAND,
  FISHER_BRAND,
  CAVAGNA_BRAND,
  PF_BRAND,
  BELGAS_BRAND,
  ELSTER_BRAND,
].sort((a, b) => a.priority - b.priority);

export const ALL_MODELS: RegulatorModel[] = [
  ...NORGAS_MODELS,
  ...MAXITROL_MODELS,
  ...MEC_MODELS,
  ...REGO_MODELS,
  ...FISHER_MODELS,
  ...CAVAGNA_MODELS,
  ...PF_MODELS,
  ...BELGAS_MODELS,
  ...ELSTER_MODELS,
];

export const BRAND_BY_ID: Record<string, BrandInfo> = Object.fromEntries(
  BRANDS.map((b) => [b.id, b]),
);

export const MODEL_BY_ID: Record<string, RegulatorModel> = Object.fromEntries(
  ALL_MODELS.map((m) => [m.id, m]),
);
