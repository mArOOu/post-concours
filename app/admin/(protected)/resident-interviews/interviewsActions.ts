"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { recalculateSpecialtyProfile } from "@/src/services/firestore/interviewAggregation";
import {
  createInterview,
  deleteInterview,
  getInterview,
  updateInterview,
  type CreateResidentInterviewInput,
  type UpdateResidentInterviewInput,
} from "@/src/services/firestore/interviews";
import { nowTimestamp } from "@/src/services/firestore/shared";

function revalidateInterviewPaths(specialtyId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/resident-interviews");
  revalidatePath("/admin/specialty-profiles");
  revalidatePath("/specialties");
  revalidatePath("/compare");
  if (specialtyId) {
    revalidatePath(`/specialties/${specialtyId}`);
  }
}

export async function createInterviewAction(input: CreateResidentInterviewInput) {
  await requireAdminSession();
  const created = await createInterview(input);
  const specialtyId = created.residentInfo?.specialtyId;
  if (created.approvalStatus === "approved" && specialtyId) {
    await recalculateSpecialtyProfile(specialtyId);
  }
  revalidateInterviewPaths(specialtyId);
}

export async function updateInterviewAction(
  id: string,
  input: UpdateResidentInterviewInput,
) {
  const admin = await requireAdminSession();
  const previous = await getInterview(id);
  const editsContent =
    input.residentInfo !== undefined || input.subjectiveAnswers !== undefined;
  const payload: UpdateResidentInterviewInput = {
    ...input,
    ...(previous && !previous.originalSnapshot && editsContent
      ? {
          originalSnapshot: {
            residentInfo: previous.residentInfo,
            subjectiveAnswers: previous.subjectiveAnswers,
            savedAt: nowTimestamp(),
          },
        }
      : {}),
    ...(input.approvalStatus === "approved"
      ? {
          approvedBy: admin.email ?? admin.uid,
          approvedAt: nowTimestamp(),
        }
      : {}),
  };

  const updated = await updateInterview(id, payload);
  const previousSpecialtyId = previous?.residentInfo?.specialtyId;
  const nextSpecialtyId = updated.residentInfo?.specialtyId;

  if (previousSpecialtyId && previousSpecialtyId !== nextSpecialtyId) {
    await recalculateSpecialtyProfile(previousSpecialtyId);
  }
  if (nextSpecialtyId) {
    await recalculateSpecialtyProfile(nextSpecialtyId);
  }

  revalidateInterviewPaths(nextSpecialtyId ?? previousSpecialtyId);
}

export async function deleteInterviewAction(id: string) {
  await requireAdminSession();
  const existing = await getInterview(id);
  await deleteInterview(id);

  const specialtyId = existing?.residentInfo?.specialtyId;
  if (specialtyId) {
    await recalculateSpecialtyProfile(specialtyId);
  }
  revalidateInterviewPaths(specialtyId);
}
