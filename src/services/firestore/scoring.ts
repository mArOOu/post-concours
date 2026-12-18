import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";

export interface ScoringResult {
  specialtyId: string;
  specialtyName: string;
  specialtySlug: string;
  matchScore: number;
  topAttributes: { attribute: string; score: number; preference: number }[];
}

type ScoringQuestion = {
  id: string;
  traitIds?: string[];
  weight?: number;
  reverseScored?: boolean;
  scaleMin?: number;
  scaleMax?: number;
  active?: boolean;
};

export function computeScoresWithQuestions(
  answers: Record<string, number>,
  scoringModel: { weights: Record<string, number> },
  specialties: {
    id: string;
    name: string;
    slug: string;
    attributeScores?: Record<string, number>;
  }[],
  questions: ScoringQuestion[],
): ScoringResult[] {
  const userAttrRaw: Record<string, { sum: number; weight: number }> = {};

  for (const question of questions) {
    if (question.active === false) {
      continue;
    }

    const answer = answers[question.id];
    if (typeof answer !== "number" || !Number.isFinite(answer)) {
      continue;
    }

    const min = question.scaleMin ?? 1;
    const max = question.scaleMax ?? 5;
    if (min >= 1 && answer === 0) {
      continue;
    }

    const clamped = Math.min(max, Math.max(min, answer));
    const oriented = question.reverseScored ? min + max - clamped : clamped;
    const normalized1to5 =
      max > min ? 1 + ((oriented - min) / (max - min)) * 4 : 3;
    const weight =
      typeof question.weight === "number" &&
      Number.isFinite(question.weight) &&
      question.weight > 0
        ? question.weight
        : 1;

    for (const rawTraitId of question.traitIds ?? []) {
      const traitId = typeof rawTraitId === "string" ? rawTraitId.trim() : "";
      if (!traitId) {
        continue;
      }

      if (!userAttrRaw[traitId]) {
        userAttrRaw[traitId] = { sum: 0, weight: 0 };
      }

      userAttrRaw[traitId].sum += normalized1to5 * weight;
      userAttrRaw[traitId].weight += weight;
    }
  }

  const userAttributes: Record<string, number> = {};
  for (const [attributeId, data] of Object.entries(userAttrRaw)) {
    if (data.weight > 0) {
      userAttributes[attributeId] = data.sum / data.weight;
    }
  }

  const modelWeights: Record<string, number> = {};
  for (const attribute of CANONICAL_ATTRIBUTES) {
    const weight = scoringModel.weights[attribute.id];
    if (typeof weight === "number" && Number.isFinite(weight) && weight > 0) {
      modelWeights[attribute.id] = weight;
    }
  }
  for (const [attributeId, weight] of Object.entries(scoringModel.weights)) {
    if (
      !(attributeId in modelWeights) &&
      typeof weight === "number" &&
      Number.isFinite(weight) &&
      weight > 0
    ) {
      modelWeights[attributeId] = weight;
    }
  }

  const totalModelWeight = Object.values(modelWeights).reduce(
    (total, weight) => total + weight,
    0,
  );

  const results: ScoringResult[] = specialties.map((specialty) => {
    const canonicalSpecialty = ALGERIAN_SPECIALTIES.find(
      (candidate) =>
        candidate.slug === specialty.slug || candidate.id === specialty.id,
    );
    const profile: Record<string, number> = {
      ...(canonicalSpecialty?.attributeScores ?? {}),
      ...(specialty.attributeScores ?? {}),
    };
    let weightedDiff = 0;
    const scoredAttributes: {
      attribute: string;
      score: number;
      preference: number;
      difference: number;
      weight: number;
    }[] = [];

    for (const [attributeId, modelWeight] of Object.entries(modelWeights)) {
      const userScore = userAttributes[attributeId] ?? 3;
      const specialtyScore = profile[attributeId] ?? 3;
      const difference = Math.abs(userScore - specialtyScore);
      weightedDiff += difference * modelWeight;

      scoredAttributes.push({
        attribute: attributeId,
        score: specialtyScore,
        preference: Math.round(userScore * 10) / 10,
        difference,
        weight: modelWeight,
      });
    }

    const maxPossibleDiff = totalModelWeight * 4;
    const rawScore =
      totalModelWeight > 0
        ? 100 - (weightedDiff / maxPossibleDiff) * 100
        : 0;
    const matchScore = Math.max(0, Math.min(100, Math.round(rawScore)));
    const topAttributes = scoredAttributes
      .sort(
        (a, b) =>
          a.difference - b.difference ||
          b.weight - a.weight ||
          a.attribute.localeCompare(b.attribute),
      )
      .slice(0, 3)
      .map(({ attribute, score, preference }) => ({
        attribute,
        score,
        preference,
      }));

    return {
      specialtyId: specialty.id,
      specialtyName: specialty.name,
      specialtySlug: specialty.slug,
      matchScore,
      topAttributes,
    };
  });

  return results.sort((a, b) => b.matchScore - a.matchScore);
}
