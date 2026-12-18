"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import {
  createInterview,
  updateInterview,
  deleteInterview,
  type CreateResidentInterviewInput,
  type UpdateResidentInterviewInput,
} from "@/src/services/firestore/interviews";

export async function createInterviewAction(input: CreateResidentInterviewInput) {
  await requireAdminSession();
  await createInterview(input);
  revalidatePath("/admin/resident-interviews");
}

export async function updateInterviewAction(id: string, input: UpdateResidentInterviewInput) {
  await requireAdminSession();
  await updateInterview(id, input);
  revalidatePath("/admin/resident-interviews");
}

export async function deleteInterviewAction(id: string) {
  await requireAdminSession();
  await deleteInterview(id);
  revalidatePath("/admin/resident-interviews");
}
