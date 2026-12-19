import { Timestamp } from "firebase-admin/firestore";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";
import { listInterviews } from "@/src/services/firestore/interviews";
import {
  createProfile,
  deleteProfile,
  getProfile,
  updateProfile,
} from "@/src/services/firestore/profiles";
import { getSpecialty, updateSpecialty } from "@/src/services/firestore/specialties";

export async function recalculateSpecialtyProfile(specialtyId: string) {
  if (!specialtyId) return;

  const allInterviews = await listInterviews();
  const approved = allInterviews.filter(
    (item) =>
      item.approvalStatus === "approved" &&
      item.residentInfo?.specialtyId === specialtyId,
  );

  const canonical = ALGERIAN_SPECIALTIES.find(
    (item) => item.id === specialtyId || item.slug === specialtyId,
  );
  const specialty = await getSpecialty(specialtyId);

  if (approved.length === 0) {
    const existingProfile = await getProfile(specialtyId);
    if (existingProfile) {
      await deleteProfile(specialtyId);
    }

    if (specialty) {
      await updateSpecialty(specialtyId, {
        ...(canonical?.attributeScores
          ? { attributeScores: canonical.attributeScores }
          : {}),
        residentInterviewIds: [],
        source: "baseline-estimate",
        updatedBy: "admin-approval",
      });
    }
    return;
  }

  const aggregatedScores: Record<string, number> = {};
  for (const attr of CANONICAL_ATTRIBUTES) {
    const vals = approved
      .map((item) => item.normalizedScores?.[attr.id])
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (vals.length > 0) {
      const mean = vals.reduce((sum, v) => sum + v, 0) / vals.length;
      aggregatedScores[attr.id] = Math.round(mean * 100) / 100;
    }
  }

  const count = approved.length;
  const confidence = Math.round(Math.min(1, count / 10) * 100) / 100;
  const interviewIds = approved.map((item) => item.id);

  const existingProfile = await getProfile(specialtyId);
  if (existingProfile) {
    await updateProfile(specialtyId, {
      algorithmVersion: "2.0.0",
      scores: aggregatedScores,
      confidence,
      numberOfResidents: count,
    });
  } else {
    await createProfile({
      id: specialtyId,
      specialtyId,
      algorithmVersion: "2.0.0",
      scores: aggregatedScores,
      confidence,
      numberOfResidents: count,
      updatedAt: Timestamp.now(),
    });
  }

  if (specialty) {
    const mergedScores = {
      ...(canonical?.attributeScores ?? {}),
      ...(specialty.attributeScores ?? {}),
      ...aggregatedScores,
    };
    await updateSpecialty(specialtyId, {
      attributeScores: mergedScores,
      residentInterviewIds: interviewIds,
      source: "resident-survey",
      updatedBy: "admin-approval",
    });
  }
}
