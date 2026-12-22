"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { revalidatePublicPages } from "@/src/utils/revalidatePublic";
import {
  createFaq,
  updateFaq,
  deleteFaq,
  type CreateFaqInput,
  type UpdateFaqInput,
} from "@/src/services/firestore/faq";

export async function createFaqAction(input: CreateFaqInput): Promise<ReturnType<typeof createFaq>> {
  await requireAdminSession();
  const result = await createFaq(input);
  revalidatePath("/admin/faq");
  revalidatePublicPages();
  return result;
}

export async function updateFaqAction(id: string, input: UpdateFaqInput) {
  await requireAdminSession();
  await updateFaq(id, input);
  revalidatePath("/admin/faq");
  revalidatePublicPages();
}

export async function deleteFaqAction(id: string) {
  await requireAdminSession();
  await deleteFaq(id);
  revalidatePath("/admin/faq");
  revalidatePublicPages();
}
