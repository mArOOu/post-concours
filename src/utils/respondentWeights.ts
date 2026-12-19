import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import type { ResidentInfo } from "@/src/services/firestore/interviews.types";

export interface WeightedInterviewInput {
  residentInfo?: ResidentInfo;
  normalizedScores?: Record<string, number>;
}

export function getRespondentWeight(info?: ResidentInfo): number {
  const role = info?.role;
  const yearRaw = (info?.year ?? "").toLowerCase();

  if (role === "specialist") {
    if (yearRaw.includes("plus de 10") || yearRaw.includes("5 à 10")) {
      return 2.0;
    }
    if (yearRaw.includes("2 à 5")) {
      return 1.85;
    }
    if (yearRaw.includes("moins de 2")) {
      return 1.7;
    }
    return 1.8;
  }

  if (role === "assistant") {
    return 1.75;
  }

  const residentMatch = yearRaw.match(/r?\s*([1-5])/);
  if (role === "resident" || residentMatch) {
    const yearNum = residentMatch ? Number(residentMatch[1]) : null;
    if (yearNum === 1) return 1.0;
    if (yearNum === 2) return 1.15;
    if (yearNum === 3) return 1.3;
    if (yearNum === 4) return 1.45;
    if (yearNum === 5) return 1.6;
    return 1.1;
  }

  return 1.0;
}

export function computeWeightedAttributeScores(
  interviews: WeightedInterviewInput[],
): Record<string, number> {
  const aggregatedScores: Record<string, number> = {};

  for (const attr of CANONICAL_ATTRIBUTES) {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const item of interviews) {
      const score = item.normalizedScores?.[attr.id];
      if (typeof score !== "number" || !Number.isFinite(score)) {
        continue;
      }
      const weight = getRespondentWeight(item.residentInfo);
      weightedSum += score * weight;
      totalWeight += weight;
    }

    if (totalWeight > 0) {
      aggregatedScores[attr.id] =
        Math.round((weightedSum / totalWeight) * 100) / 100;
    }
  }

  return aggregatedScores;
}
