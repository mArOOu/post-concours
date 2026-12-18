import { requireAdminPageSession } from "@/lib/auth/session";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { listAttributeDefinitions } from "@/src/services/firestore/settings";
import { listSpecialties } from "@/src/services/firestore/specialties";
import SpecialtyProfilesClient from "./SpecialtyProfilesClient";

const canonicalOrder = new Map<string, number>(
  CANONICAL_ATTRIBUTES.map((attr, index) => [attr.id, index]),
);

export default async function AdminSpecialtyProfilesPage() {
  await requireAdminPageSession();

  const [specialties, defs] = await Promise.all([
    listSpecialties(),
    listAttributeDefinitions(),
  ]);

  const activeDefs = defs
    .filter((def) => def.active !== false)
    .map((def) => ({ id: def.id, name: def.name }));

  const attributes = (
    activeDefs.length > 0
      ? activeDefs
      : CANONICAL_ATTRIBUTES.map((attr) => ({ id: attr.id, name: attr.name }))
  ).sort((a, b) => {
    const orderA = canonicalOrder.get(a.id);
    const orderB = canonicalOrder.get(b.id);
    if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
    if (orderA !== undefined) return -1;
    if (orderB !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });

  const typedSpecialties = specialties as unknown as Parameters<
    typeof SpecialtyProfilesClient
  >[0]["specialties"];

  return (
    <SpecialtyProfilesClient
      specialties={typedSpecialties}
      attributes={attributes}
    />
  );
}
