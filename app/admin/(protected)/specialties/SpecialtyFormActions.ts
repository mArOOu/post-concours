"use server";

import { requireAdminSession } from "@/lib/auth/session";
import {
  createSpecialty as _createSpecialty,
  updateSpecialty as _updateSpecialty,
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
  return _createSpecialty(data);
}

export async function updateSpecialtyAction(id: string, data: UpdateSpecialtyInput) {
  await requireAdminSession();
  return _updateSpecialty(id, data);
}
