"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { updateSpecialtyAttributeScores } from "@/src/services/firestore/specialties";
import { revalidatePublicPages } from "@/src/utils/revalidatePublic";

export async function updateProfileScoreAction(specialtyId: string, attrId: string, value: number) {
  await requireAdminSession();
  await updateSpecialtyAttributeScores(specialtyId, { [attrId]: value });
  revalidatePath("/admin/scores");
  revalidatePath("/admin/specialty-profiles");
  revalidatePublicPages(specialtyId);
}
