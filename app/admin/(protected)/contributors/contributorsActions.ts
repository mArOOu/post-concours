"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { revalidatePublicPages } from "@/src/utils/revalidatePublic";
import {
  createContributor,
  deleteContributor,
  updateContributor,
  type ContributorType,
  type CreateContributorInput,
  type UpdateContributorInput,
} from "@/src/services/firestore/contributors";

const ALLOWED_TYPES: ContributorType[] = [
  "story-share",
  "community-relay",
  "testimonial",
];

function sanitizeProfileUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Le lien de profil doit être une URL valide (https://...).");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Le lien de profil doit commencer par http:// ou https://.");
  }
  return parsed.toString();
}

function revalidateContributorPaths() {
  revalidatePath("/admin/contributors");
  revalidatePublicPages();
}

export async function createContributorAction(input: {
  name: string;
  role?: string;
  handle?: string;
  profileUrl?: string;
  contributionType: ContributorType;
  active?: boolean;
}) {
  await requireAdminSession();

  const name = input.name?.trim();
  if (!name) {
    throw new Error("Le nom ou pseudo est obligatoire.");
  }

  const contributionType = ALLOWED_TYPES.includes(input.contributionType)
    ? input.contributionType
    : "story-share";
  const profileUrl = sanitizeProfileUrl(input.profileUrl);
  const role = input.role?.trim() || undefined;
  const handle = input.handle?.trim() || undefined;

  const payload: CreateContributorInput = {
    id: crypto.randomUUID(),
    name,
    contributionType,
    active: input.active ?? true,
    ...(role ? { role } : {}),
    ...(handle ? { handle } : {}),
    ...(profileUrl ? { profileUrl } : {}),
  };

  await createContributor(payload);
  revalidateContributorPaths();
}

export async function updateContributorAction(
  id: string,
  input: UpdateContributorInput,
) {
  await requireAdminSession();

  const payload: UpdateContributorInput = { ...input };
  if (input.profileUrl !== undefined) {
    payload.profileUrl = sanitizeProfileUrl(input.profileUrl);
  }
  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new Error("Le nom ou pseudo est obligatoire.");
    }
    payload.name = trimmed;
  }

  await updateContributor(id, payload);
  revalidateContributorPaths();
}

export async function deleteContributorAction(id: string) {
  await requireAdminSession();
  await deleteContributor(id);
  revalidateContributorPaths();
}
