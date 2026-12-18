import { listSpecialties } from "@/src/services/firestore/specialties";
import { requireAdminPageSession } from "@/lib/auth/session";
import { SpecialtiesClient } from "./SpecialtiesClient";

export default async function AdminSpecialtiesPage() {
  await requireAdminPageSession();

  const specialties = (await listSpecialties()) as unknown as Parameters<typeof SpecialtiesClient>[0]["specialties"];
  return <SpecialtiesClient specialties={specialties} />;
}
