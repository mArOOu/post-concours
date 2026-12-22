"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { revalidatePublicPages } from "@/src/utils/revalidatePublic";
import {
  createSpecialty as _createSpecialty,
  updateSpecialty as _updateSpecialty,
  deleteSpecialty as _deleteSpecialty,
  getSpecialty as _getSpecialty,
  type CreateSpecialtyInput,
  type UpdateSpecialtyInput,
} from "@/src/services/firestore/specialties";

export async function getSpecialtyAction(id: string) {
  await requireAdminSession();
  return _getSpecialty(id);
}

export async function createSpecialtyAction(data: CreateSpecialtyInput) {
  await requireAdminSession();
  const result = await _createSpecialty(data);
  revalidatePath("/admin/specialties");
  revalidatePublicPages(result.slug ?? result.id);
  return result;
}

export async function updateSpecialtyAction(id: string, data: UpdateSpecialtyInput) {
  await requireAdminSession();
  const result = await _updateSpecialty(id, data);
  revalidatePath("/admin/specialties");
  revalidatePublicPages(result.slug ?? id);
  return result;
}

export async function deleteSpecialtyAction(id: string) {
  await requireAdminSession();
  await _deleteSpecialty(id);
  revalidatePath("/admin/specialties");
  revalidatePublicPages();
}
