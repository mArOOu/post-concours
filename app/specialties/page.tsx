import PublicShell from "@/src/components/layout/PublicShell";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { ALGERIAN_SPECIALTIES } from "@/src/constants/medmatchData";
import SpecialtiesExplorerClient from "./SpecialtiesExplorerClient";

export const revalidate = 3600;

export default async function SpecialtiesPage() {
  let specialties: Awaited<ReturnType<typeof listSpecialties>> = [];
  try {
    specialties = await listSpecialties();
  } catch (error) {
    console.error("Impossible de charger les spécialités.", error);
  }

  const activeSpecialties = specialties.filter(
    (specialty) => specialty.active !== false,
  );
  const display = [
    ...(activeSpecialties.length > 0
      ? activeSpecialties
      : ALGERIAN_SPECIALTIES),
  ]
    .sort((specialty, other) => specialty.name.localeCompare(other.name, "fr"))
    .map((specialty) => ({
      id: specialty.id,
      slug: specialty.slug,
      name: specialty.name,
      category: specialty.category,
      shortSummary: specialty.shortSummary ?? "",
      keywords: specialty.keywords ?? [],
      attributeScores: specialty.attributeScores ?? {},
      reviewCount:
        "residentInterviewIds" in specialty
          ? specialty.residentInterviewIds?.length ?? 0
          : 0,
      source:
        "source" in specialty
          ? specialty.source ?? "baseline-estimate"
          : "baseline-estimate",
    }));

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 pt-10 pb-8 sm:px-8 sm:pt-14">
        <header className="animate-enter max-w-3xl">
          <h1 className="font-display text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
            Les spécialités du résidanat
          </h1>
          <p className="mt-4 text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Parcourez les {display.length} spécialités disponibles en Algérie.
            Recherchez par nom, domaine ou mot-clé, puis consultez les fiches et
            comparez les possibilités.
          </p>
        </header>

        <SpecialtiesExplorerClient specialties={display} />
      </main>
    </PublicShell>
  );
}
