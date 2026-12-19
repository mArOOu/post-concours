import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import {
  ALGERIAN_SPECIALTIES,
  BASELINE_SCORING_WEIGHTS,
  CANONICAL_ATTRIBUTES,
  STARTER_QUESTIONS,
} from "@/src/constants/medmatchData";
import { recalculateAllApprovedSpecialtyProfiles } from "@/src/services/firestore/interviewAggregation";
import {
  createQuestion,
  getQuestion,
  updateQuestion,
} from "@/src/services/firestore/questions";
import {
  createAttributeDefinition,
  createScoringModel,
  getAttributeDefinition,
  getScoringModel,
  updateAttributeDefinition,
  updateScoringModel,
} from "@/src/services/firestore/settings";
import {
  createSpecialty,
  getSpecialty,
  updateSpecialty,
} from "@/src/services/firestore/specialties";

async function cleanupLegacyAndPlaceholderDocs() {
  const db = getFirebaseAdminDb();

  // Remove empty `{}` placeholder docs from setup (never touch `admins` or `responses`)
  const collectionsToCheck = [
    "attributeDefinitions",
    "questions",
    "residentInterviews",
    "specialtyProfiles",
    "specialties",
  ];

  let deletedEmptyCount = 0;
  for (const colName of collectionsToCheck) {
    const snap = await db.collection(colName).get();
    for (const doc of snap.docs) {
      if (Object.keys(doc.data()).length === 0) {
        await doc.ref.delete();
        deletedEmptyCount += 1;
      }
    }
  }

  const interviewMigrations: Record<string, string> = {
    "chirurgie-digestive": "chirurgie-viscerale",
    "carcinologie-medicale": "oncologie",
    "chirurgie-thoracique-cv": "chirurgie-cardiovasculaire",
  };
  const interviewSnap = await db.collection("residentInterviews").get();
  let migratedInterviews = 0;
  for (const doc of interviewSnap.docs) {
    const data = doc.data();
    const oldId = data.residentInfo?.specialtyId;
    const newId = typeof oldId === "string" ? interviewMigrations[oldId] : undefined;
    if (newId) {
      await doc.ref.set(
        {
          ...data,
          residentInfo: {
            ...data.residentInfo,
            specialtyId: newId,
          },
        },
        { merge: false },
      );
      migratedInterviews += 1;
    }
  }

  const legacySpecialties = [
    "test",
    "internal-medicine",
    "radiology",
    "general-surgery",
    "stomatologie",
    "carcinologie-medicale",
    "chirurgie-thoracique-cv",
    "chirurgie-digestive",
  ];
  for (const id of legacySpecialties) {
    const ref = db.collection("specialties").doc(id);
    const snap = await ref.get();
    if (snap.exists) {
      await ref.delete();
    }
    const profileRef = db.collection("specialtyProfiles").doc(id);
    const profileSnap = await profileRef.get();
    if (profileSnap.exists) {
      await profileRef.delete();
    }
  }

  const legacyAttributes = ["work-hours", "imaging"];
  for (const id of legacyAttributes) {
    const ref = db.collection("attributeDefinitions").doc(id);
    const snap = await ref.get();
    if (snap.exists) {
      await ref.delete();
    }
  }

  console.log(
    `Cleanup complete (removed ${deletedEmptyCount} empty placeholder docs, migrated ${migratedInterviews} interviews, and removed legacy specialty/attribute records).`,
  );
}

async function main() {
  await cleanupLegacyAndPlaceholderDocs();

  // 1. Upsert canonical 12 attribute definitions (1-5 scale)
  for (const attr of CANONICAL_ATTRIBUTES) {
    const existing = await getAttributeDefinition(attr.id);
    const payload = {
      id: attr.id,
      name: attr.name,
      description: attr.description,
      scaleMin: attr.scaleMin,
      scaleMax: attr.scaleMax,
      category: attr.category,
      active: attr.active,
    };

    if (existing) {
      await updateAttributeDefinition(attr.id, payload);
    } else {
      await createAttributeDefinition(payload);
    }
  }

  // 2. Upsert baseline-v1 scoring model with 12-dimension weights
  const baselineModelPayload = {
    id: "baseline-v1",
    name: "Baseline Scoring Model (12D)",
    version: "2.0.0",
    description:
      "Modèle de matching à 12 dimensions (échelle 1–5) aligné sur la réalité algérienne.",
    weights: BASELINE_SCORING_WEIGHTS,
    active: true,
  };

  if (await getScoringModel("baseline-v1")) {
    await updateScoringModel("baseline-v1", baselineModelPayload);
  } else {
    await createScoringModel(baselineModelPayload);
  }

  // 3. Upsert all 42 Algerian specialties
  for (const sp of ALGERIAN_SPECIALTIES) {
    const existing = await getSpecialty(sp.id);
    if (existing) {
      const keepSurveyScores = existing.source === "resident-survey" && existing.attributeScores;
      await updateSpecialty(sp.id, {
        slug: sp.slug,
        name: sp.name,
        category: sp.category,
        shortSummary: sp.shortSummary,
        overview: sp.overview,
        typicalDay: sp.typicalDay,
        residency: sp.residency,
        pros: sp.pros,
        cons: sp.cons,
        commonDiseases: sp.commonDiseases,
        keywords: sp.keywords,
        active: sp.active,
        reviewStatus: sp.reviewStatus,
        faqIds: existing.faqIds ?? [],
        residentInterviewIds: existing.residentInterviewIds ?? [],
        attributeScores: keepSurveyScores ? existing.attributeScores : sp.attributeScores,
        source: keepSurveyScores ? existing.source : "baseline-estimate",
        updatedBy: "seed",
      });
    } else {
      await createSpecialty({
        id: sp.id,
        slug: sp.slug,
        name: sp.name,
        category: sp.category,
        shortSummary: sp.shortSummary,
        overview: sp.overview,
        typicalDay: sp.typicalDay,
        residency: sp.residency,
        pros: sp.pros,
        cons: sp.cons,
        commonDiseases: sp.commonDiseases,
        keywords: sp.keywords,
        faqIds: [],
        residentInterviewIds: [],
        attributeScores: sp.attributeScores,
        active: sp.active,
        reviewStatus: sp.reviewStatus,
        source: "baseline-estimate",
        createdBy: "seed",
        updatedBy: "seed",
      });
    }
  }

  // 4. Upsert 12 French starter questions aligned 1:1 with the 12 attributes
  for (const q of STARTER_QUESTIONS) {
    if (await getQuestion(q.id)) {
      await updateQuestion(q.id, q);
    } else {
      await createQuestion(q);
    }
  }

  // 5. Recalculate seniority-weighted specialty profiles for all approved interviews
  const recalculated = await recalculateAllApprovedSpecialtyProfiles();

  console.log(
    `Seed completed: ${CANONICAL_ATTRIBUTES.length} attributes, ${ALGERIAN_SPECIALTIES.length} specialties, ${STARTER_QUESTIONS.length} questions, 1 scoring model, ${recalculated.length} specialtyProfiles recalculated.`,
  );
}

main().catch((error) => {
  console.error("Seed failed.", error);
  process.exitCode = 1;
});
