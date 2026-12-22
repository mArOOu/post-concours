"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { revalidatePublicPages } from "@/src/utils/revalidatePublic";
import {
  createAttributeDefinition,
  updateAttributeDefinition,
  deleteAttributeDefinition,
  type CreateAttributeDefinitionInput,
  type UpdateAttributeDefinitionInput,
} from "@/src/services/firestore/settings";
import {
  createScoringModel,
  updateScoringModel,
  deleteScoringModel,
  type CreateScoringModelInput,
  type UpdateScoringModelInput,
} from "@/src/services/firestore/settings";

export async function createAttributeDefinitionAction(data: CreateAttributeDefinitionInput) {
  await requireAdminSession();
  await createAttributeDefinition(data);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}

export async function updateAttributeDefinitionAction(id: string, data: UpdateAttributeDefinitionInput) {
  await requireAdminSession();
  await updateAttributeDefinition(id, data);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}

export async function deleteAttributeDefinitionAction(id: string) {
  await requireAdminSession();
  await deleteAttributeDefinition(id);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}

export async function createScoringModelAction(data: CreateScoringModelInput) {
  await requireAdminSession();
  await createScoringModel(data);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}

export async function updateScoringModelAction(id: string, data: UpdateScoringModelInput) {
  await requireAdminSession();
  await updateScoringModel(id, data);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}

export async function deleteScoringModelAction(id: string) {
  await requireAdminSession();
  await deleteScoringModel(id);
  revalidatePath("/admin/settings");
  revalidatePublicPages();
}
