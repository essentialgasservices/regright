export type GasType = "NG" | "LP";

export type RegulatorStage =
  | "first-stage"
  | "second-stage"
  | "twin-stage"
  | "line"
  | "service"
  | "appliance"
  | "high-pressure";

export type SvgFamily =
  | "lever-line"
  | "stf-appliance"
  | "service-bell"
  | "flanged-balanced"
  | "lp-first-stage"
  | "lp-second-stage"
  | "lp-twin-stage"
  | "high-pressure-627"
  | "governor-opd";

export interface SpringSpec {
  color: string;
  colorHex?: string;
  range: string;
  minWc: number; // outlet min in inches w.c. (1 psig = 27.7″ w.c.)
  maxWc: number; // outlet max in inches w.c.
  partNumber?: string;
  notes?: string;
}

export interface OrificeSpec {
  size: string;
  maxInletPsig: number;
  partNumber?: string;
}

export interface CapacityRow {
  inletPsig: number;
  outletLabel: string;
  orificeSize?: string;
  ngBtuHr?: number; // BTU/hr (0.60 SG NG, 1 CFH = 1,000 BTU/hr)
  lpBtuHr?: number; // BTU/hr (1.53 SG LP, 1 CFH = 2,500 BTU/hr)
  notes?: string;
}

export interface RegulatorModel {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  family: string;
  partNumbers: string[];
  summary: string;
  designType: "Lever-acting" | "Direct-acting" | "Balanced-valve" | "Straight-Thru-Flow" | "Two-stage integral";
  gasTypes: GasType[];
  stages: RegulatorStage[];
  svgFamily: SvgFamily;
  svgAccent?: string; // e.g., red bonnet for LP first stage, brown/green for second stage
  inletPressureLabel: string;
  minInletPsig: number;
  maxInletPsig: number;
  maxEmergencyInletPsig?: number;
  outletPressureLabel: string;
  minOutletWc: number; // inches w.c.
  maxOutletWc: number; // inches w.c.
  maxCapacityBtuHrNg?: number;
  maxCapacityBtuHrLp?: number;
  capacitySummary: string;
  connections: string;
  ventSize: string;
  ventOptions?: string;
  approvals?: string;
  springs: SpringSpec[];
  orifices: OrificeSpec[];
  capacityTable: CapacityRow[];
  fieldHighlights: string[];
  sourceLabel: string;
  sourceUrl: string;
  catalogUrl: string;
  catalogLabel: string;
}

export interface BrandInfo {
  id: string;
  name: string;
  shortName: string;
  priority: number;
  tagline: string;
  catalogUrl: string;
  catalogLabel: string;
}

export interface DiagnosisSymptom {
  id: string;
  title: string;
  shortTitle: string;
  category: "Pressure" | "Vent & Relief" | "Flow & Sizing" | "Propane / Cold" | "Noise & Stability";
  summary: string;
  likelyCauses: string[];
  fieldChecks: string[];
  safetyNote?: string;
}

export interface FieldNote {
  id: string;
  brandId: string;
  modelId: string | null; // null = applies to whole brand
  modelName: string | null;
  symptomId: string;
  symptomLabel: string;
  finding: string;
  author: string;
  createdAt: string; // ISO 8601
  isSeed?: boolean;
  pendingSync?: boolean;
}
