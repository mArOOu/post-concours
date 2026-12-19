import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import {
  assertDocumentDoesNotExist,
  assertDocumentExists,
  getCollection,
  getDocument,
  listCollection,
  nowTimestamp,
} from "./shared";

export type ContributorType = "story-share" | "community-relay" | "testimonial";

export interface ContributorRecord {
  id: string;
  name: string;
  role?: string;
  handle?: string;
  profileUrl?: string;
  contributionType: ContributorType;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type CreateContributorInput = Omit<
  ContributorRecord,
  "createdAt" | "updatedAt"
>;

export type UpdateContributorInput = Partial<
  Omit<ContributorRecord, "id" | "createdAt" | "updatedAt">
>;

const contributorsCollection = getCollection<ContributorRecord>("contributors");

export async function listContributors(): Promise<ContributorRecord[]> {
  return listCollection<ContributorRecord>(
    contributorsCollection as unknown as import("firebase-admin/firestore").CollectionReference<DocumentData>,
  );
}

export async function getContributor(
  id: string,
): Promise<ContributorRecord | null> {
  return getDocument<ContributorRecord>(
    contributorsCollection as unknown as import("firebase-admin/firestore").CollectionReference<DocumentData>,
    id,
  );
}

export async function createContributor(
  input: CreateContributorInput,
): Promise<ContributorRecord> {
  await assertDocumentDoesNotExist(
    contributorsCollection as unknown as import("firebase-admin/firestore").CollectionReference<DocumentData>,
    input.id,
    "Contributor",
  );

  const timestamp = nowTimestamp();
  const record: ContributorRecord = {
    ...input,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await contributorsCollection.doc(input.id).set(record);
  return record;
}

export async function updateContributor(
  id: string,
  input: UpdateContributorInput,
): Promise<ContributorRecord> {
  await assertDocumentExists(
    contributorsCollection as unknown as import("firebase-admin/firestore").CollectionReference<DocumentData>,
    id,
    "Contributor",
  );

  const existing = await getContributor(id);
  if (!existing) {
    throw new Error(`Contributor "${id}" disappeared during update.`);
  }

  const updated: ContributorRecord = {
    ...existing,
    ...input,
    updatedAt: nowTimestamp(),
  };

  await contributorsCollection.doc(id).set(updated);
  return updated;
}

export async function deleteContributor(id: string): Promise<void> {
  await assertDocumentExists(
    contributorsCollection as unknown as import("firebase-admin/firestore").CollectionReference<DocumentData>,
    id,
    "Contributor",
  );

  await contributorsCollection.doc(id).delete();
}
