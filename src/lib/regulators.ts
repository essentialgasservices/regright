import {
  ALL_MODELS,
  type GasType,
  type OrificeSpec,
  type RegulatorModel,
  type RegulatorStage,
  type SpringSpec,
} from "../data";

export const WC_PER_PSI = 27.7;

export const STAGE_LABELS: Record<RegulatorStage, string> = {
  "first-stage": "1st Stage (LP)",
  "second-stage": "2nd Stage (LP)",
  "twin-stage": "Twin-Stage (LP)",
  line: "Line Pressure",
  service: "Service",
  appliance: "Appliance",
  "high-pressure": "High Pressure",
};

export interface BrowseFilter {
  brandId?: string;
  query?: string;
  gasType?: GasType | "ALL";
  stage?: RegulatorStage | "ALL";
  inletPsig?: number | null;
  outletWc?: number | null;
}

export function filterModels(models: RegulatorModel[], filter: BrowseFilter): RegulatorModel[] {
  const q = (filter.query ?? "").trim().toLowerCase();
  return models.filter((m) => {
    if (filter.brandId && filter.brandId !== "ALL" && m.brandId !== filter.brandId) {
      return false;
    }
    if (filter.gasType && filter.gasType !== "ALL" && !m.gasTypes.includes(filter.gasType)) {
      return false;
    }
    if (filter.stage && filter.stage !== "ALL" && !m.stages.includes(filter.stage)) {
      return false;
    }
    if (filter.inletPsig != null && !Number.isNaN(filter.inletPsig) && filter.inletPsig > 0) {
      if (filter.inletPsig < m.minInletPsig || filter.inletPsig > m.maxInletPsig) {
        return false;
      }
    }
    if (filter.outletWc != null && !Number.isNaN(filter.outletWc) && filter.outletWc > 0) {
      if (filter.outletWc < m.minOutletWc || filter.outletWc > m.maxOutletWc) {
        return false;
      }
    }
    if (q) {
      const hay = [
        m.name,
        m.brandName,
        m.family,
        m.summary,
        m.designType,
        m.connections,
        ...m.partNumbers,
        ...m.springs.flatMap((s) => [s.color, s.range, s.partNumber ?? ""]),
        ...m.orifices.flatMap((o) => [o.size, o.partNumber ?? ""]),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface CrossRefMatch {
  model: RegulatorModel;
  score: number;
  reasons: string[];
}

export function findCrossReferences(
  source: RegulatorModel,
  pool: RegulatorModel[] = ALL_MODELS,
  limit = 6,
): CrossRefMatch[] {
  const matches: CrossRefMatch[] = [];

  for (const candidate of pool) {
    if (candidate.id === source.id || candidate.brandId === source.brandId) continue;

    // Must share at least one gas type
    const sharedGas = source.gasTypes.filter((g) => candidate.gasTypes.includes(g));
    if (sharedGas.length === 0) continue;

    // Must share at least one stage/function
    const sharedStages = source.stages.filter((s) => candidate.stages.includes(s));
    if (sharedStages.length === 0) continue;

    // Check outlet pressure overlap
    const outletOverlapMin = Math.max(source.minOutletWc, candidate.minOutletWc);
    const outletOverlapMax = Math.min(source.maxOutletWc, candidate.maxOutletWc);
    if (outletOverlapMax < outletOverlapMin) continue;

    // Check inlet pressure overlap
    const inletOverlapMin = Math.max(source.minInletPsig, candidate.minInletPsig);
    const inletOverlapMax = Math.min(source.maxInletPsig, candidate.maxInletPsig);
    if (inletOverlapMax < inletOverlapMin) continue;

    let score = sharedStages.length * 30 + sharedGas.length * 10;
    const reasons: string[] = [
      `Same function: ${sharedStages.map((s) => STAGE_LABELS[s]).join(", ")}`,
      `Gas: ${sharedGas.join(" / ")}`,
    ];

    if (candidate.designType === source.designType) {
      score += 15;
      reasons.push(`Same design: ${candidate.designType}`);
    }

    // Compare capacity proximity
    const srcCap = source.maxCapacityBtuHrNg ?? source.maxCapacityBtuHrLp ?? 0;
    const candCap = candidate.maxCapacityBtuHrNg ?? candidate.maxCapacityBtuHrLp ?? 0;
    if (srcCap > 0 && candCap > 0) {
      const ratio = candCap / srcCap;
      if (ratio >= 0.5 && ratio <= 2.5) {
        score += 20;
        reasons.push("Comparable capacity range");
      } else if (ratio > 2.5) {
        score += 5;
        reasons.push("Higher capacity option");
      }
    }

    // Bonus for primary brand Norgas when cross-referencing from another brand
    if (candidate.brandId === "norgas") {
      score += 8;
    }

    matches.push({ model: candidate, score, reasons });
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

export interface FinderInput {
  gasType: GasType;
  inletPsig: number;
  outletValue: number;
  outletUnit: "wc" | "psig";
  loadValue: number;
  loadUnit: "btuhr" | "cfh";
}

export interface FinderCandidate {
  model: RegulatorModel;
  matchingSprings: SpringSpec[];
  validOrifices: OrificeSpec[];
  requiredBtuHr: number;
  estimatedMaxBtuHr: number | null;
  headroomNote: string;
}

export function convertLoadToBtuHr(value: number, unit: "btuhr" | "cfh", gasType: GasType): number {
  if (unit === "btuhr") return value;
  // Standard fuel gas factors: NG ~ 1,000 BTU/CFH, LP ~ 2,500 BTU/CFH
  return gasType === "LP" ? value * 2500 : value * 1000;
}

export function findRegulatorCandidates(
  input: FinderInput,
  pool: RegulatorModel[] = ALL_MODELS,
): FinderCandidate[] {
  const outletWc = input.outletUnit === "psig" ? input.outletValue * WC_PER_PSI : input.outletValue;
  const requiredBtuHr = convertLoadToBtuHr(input.loadValue, input.loadUnit, input.gasType);
  const results: FinderCandidate[] = [];

  for (const model of pool) {
    if (!model.gasTypes.includes(input.gasType)) continue;
    if (input.inletPsig < model.minInletPsig || input.inletPsig > model.maxInletPsig) continue;
    if (outletWc < model.minOutletWc || outletWc > model.maxOutletWc) continue;

    const matchingSprings = model.springs.filter(
      (s) => outletWc >= s.minWc - 0.1 && outletWc <= s.maxWc + 0.1,
    );
    const validOrifices = model.orifices.filter((o) => input.inletPsig <= o.maxInletPsig);
    if (validOrifices.length === 0) continue;

    const rawCap =
      input.gasType === "LP"
        ? (model.maxCapacityBtuHrLp ?? (model.maxCapacityBtuHrNg ? Math.round(model.maxCapacityBtuHrNg * 1.57) : null))
        : (model.maxCapacityBtuHrNg ?? null);

    if (rawCap != null && requiredBtuHr > 0 && rawCap < requiredBtuHr) {
      continue;
    }

    let headroomNote = "Verify exact capacity at your inlet pressure on the model's table.";
    if (rawCap != null && requiredBtuHr > 0) {
      const pct = Math.round((requiredBtuHr / rawCap) * 100);
      headroomNote = `Load is ~${pct}% of max listed capacity (${rawCap.toLocaleString()} BTU/hr) — verify at ${input.inletPsig} psig inlet.`;
    }

    results.push({
      model,
      matchingSprings: matchingSprings.length > 0 ? matchingSprings : model.springs.slice(0, 2),
      validOrifices,
      requiredBtuHr,
      estimatedMaxBtuHr: rawCap,
      headroomNote,
    });
  }

  // Sort: Norgas first, then tightest reasonable capacity fit (avoid wildly oversized when smaller works)
  return results.sort((a, b) => {
    if (a.model.brandId === "norgas" && b.model.brandId !== "norgas") return -1;
    if (b.model.brandId === "norgas" && a.model.brandId !== "norgas") return 1;
    const capA = a.estimatedMaxBtuHr ?? Number.MAX_SAFE_INTEGER;
    const capB = b.estimatedMaxBtuHr ?? Number.MAX_SAFE_INTEGER;
    return capA - capB;
  });
}

export function formatBtu(btu?: number | null): string {
  if (btu == null || Number.isNaN(btu)) return "See catalog";
  if (btu >= 1_000_000) {
    const m = btu / 1_000_000;
    return `${m >= 10 ? m.toFixed(1) : m.toFixed(2).replace(/\.00$/, "")}M BTU/hr`;
  }
  return `${btu.toLocaleString()} BTU/hr`;
}
