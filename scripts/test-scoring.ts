import assert from "node:assert/strict";
import { ALGERIAN_SPECIALTIES } from "../src/constants/medmatchData";
import { computeScoresWithQuestions } from "../src/services/firestore/scoring";
import {
  computeWeightedAttributeScores,
  getRespondentWeight,
} from "../src/utils/respondentWeights";
import { getMatchTier } from "../src/utils/matchLabels";
import { getEvidenceLevel } from "../src/utils/evidence";

const oneAttributeModel = { weights: { lifestyle: 1 } };
const lifestyleSpecialty = {
  id: "test-specialty",
  slug: "test-specialty",
  name: "Spécialité de test",
  attributeScores: { lifestyle: 5 },
};

const perfectMatch = computeScoresWithQuestions(
  { q1: 5 },
  oneAttributeModel,
  [lifestyleSpecialty],
  [{ id: "q1", traitIds: ["lifestyle"] }],
)[0];
assert.equal(perfectMatch.matchScore, 100);

const oppositeMatch = computeScoresWithQuestions(
  { q1: 1 },
  oneAttributeModel,
  [lifestyleSpecialty],
  [{ id: "q1", traitIds: ["lifestyle"] }],
)[0];
assert.equal(oppositeMatch.matchScore, 0);

const reverseFivePointMatch = computeScoresWithQuestions(
  { q1: 1 },
  oneAttributeModel,
  [lifestyleSpecialty],
  [
    {
      id: "q1",
      traitIds: ["lifestyle"],
      reverseScored: true,
      scaleMin: 1,
      scaleMax: 5,
    },
  ],
)[0];
assert.equal(reverseFivePointMatch.matchScore, 100);

const reverseTenPointMatch = computeScoresWithQuestions(
  { q1: 1 },
  oneAttributeModel,
  [lifestyleSpecialty],
  [
    {
      id: "q1",
      traitIds: ["lifestyle"],
      reverseScored: true,
      scaleMin: 1,
      scaleMax: 10,
    },
  ],
)[0];
assert.equal(reverseTenPointMatch.matchScore, 100);

const ignoresInactiveAndSentinelAnswers = computeScoresWithQuestions(
  { active: 5, inactive: 1, sentinel: 0 },
  oneAttributeModel,
  [lifestyleSpecialty],
  [
    { id: "active", traitIds: ["lifestyle"] },
    { id: "inactive", traitIds: ["lifestyle"], active: false },
    { id: "sentinel", traitIds: ["lifestyle"] },
  ],
)[0];
assert.equal(ignoresInactiveAndSentinelAnswers.matchScore, 100);

const canonicalCardiology = ALGERIAN_SPECIALTIES.find(
  (specialty) => specialty.slug === "cardiologie",
);
assert.ok(canonicalCardiology);
const baselineDimension = Object.entries(
  canonicalCardiology.attributeScores,
).find(([id, score]) => id !== "lifestyle" && score !== 3);
assert.ok(baselineDimension);

const [baselineAttribute, baselineScore] = baselineDimension;
const partialLifestyleScore =
  canonicalCardiology.attributeScores.lifestyle === 1 ? 5 : 1;
const mergedPartialProfile = computeScoresWithQuestions(
  { lifestyleQuestion: partialLifestyleScore, baselineQuestion: baselineScore },
  {
    weights: {
      lifestyle: 1,
      [baselineAttribute]: 1,
    },
  },
  [
    {
      id: canonicalCardiology.id,
      slug: canonicalCardiology.slug,
      name: canonicalCardiology.name,
      attributeScores: { lifestyle: partialLifestyleScore },
    },
  ],
  [
    { id: "lifestyleQuestion", traitIds: ["lifestyle"] },
    { id: "baselineQuestion", traitIds: [baselineAttribute] },
  ],
)[0];
assert.equal(mergedPartialProfile.matchScore, 100);

const emptyWeightsResult = computeScoresWithQuestions(
  { q1: 5 },
  { weights: {} },
  [lifestyleSpecialty],
  [{ id: "q1", traitIds: ["lifestyle"] }],
)[0];
assert.equal(emptyWeightsResult.matchScore, 0);
assert.ok(Number.isFinite(emptyWeightsResult.matchScore));

// Seniority weighting checks (R1 < R5 < Assistant < Specialist)
const wR1 = getRespondentWeight({ specialtyId: "radiologie", role: "resident", year: "R1" });
const wR5 = getRespondentWeight({ specialtyId: "radiologie", role: "resident", year: "R5" });
const wAssistant = getRespondentWeight({ specialtyId: "radiologie", role: "assistant" });
const wSpecialist = getRespondentWeight({
  specialtyId: "radiologie",
  role: "specialist",
  year: "5 à 10 ans",
});
assert.ok(wR5 > wR1, "R5 must outweigh R1");
assert.ok(wAssistant > wR5, "Assistant must outweigh R5");
assert.ok(wSpecialist > wAssistant, "Senior specialist must outweigh assistant");

const weightedScores = computeWeightedAttributeScores([
  { residentInfo: { specialtyId: "radiologie", role: "resident", year: "R1" }, normalizedScores: { lifestyle: 1 } },
  { residentInfo: { specialtyId: "radiologie", role: "resident", year: "R5" }, normalizedScores: { lifestyle: 5 } },
]);
assert.ok(weightedScores.lifestyle > 3, `Expected R5 to pull average above 3, got ${weightedScores.lifestyle}`);

// Match tier boundary checks
assert.deepEqual(getMatchTier(80), { label: "Très bonne affinité", tone: "strong" });
assert.deepEqual(getMatchTier(79.9), { label: "Bonne affinité", tone: "good" });
assert.deepEqual(getMatchTier(65), { label: "Bonne affinité", tone: "good" });
assert.deepEqual(getMatchTier(50), { label: "Affinité moyenne", tone: "medium" });
assert.deepEqual(getMatchTier(49), { label: "Peu adaptée", tone: "low" });

// Evidence level checks
assert.deepEqual(getEvidenceLevel(0), {
  label: "Estimation initiale",
  countLabel: "Aucun avis terrain pour l'instant",
  tone: "none",
});
assert.deepEqual(getEvidenceLevel(1), {
  label: "Données limitées",
  countLabel: "Basé sur 1 avis",
  tone: "low",
});
assert.deepEqual(getEvidenceLevel(2), {
  label: "Données limitées",
  countLabel: "Basé sur 2 avis",
  tone: "low",
});
assert.deepEqual(getEvidenceLevel(3), {
  label: "Confiance moyenne",
  countLabel: "Basé sur 3 avis",
  tone: "medium",
});
assert.deepEqual(getEvidenceLevel(5), {
  label: "Confiance moyenne",
  countLabel: "Basé sur 5 avis",
  tone: "medium",
});
assert.deepEqual(getEvidenceLevel(6), {
  label: "Bonne confiance",
  countLabel: "Basé sur 6 avis",
  tone: "high",
});

console.log("Tous les tests du calcul ont réussi.");
