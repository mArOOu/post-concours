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
      source:
        "source" in specialty
          ? specialty.source ?? "baseline-estimate"
          : "baseline-estimate",
    }));

  return (
      <PublicShell>
        <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
          <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
              Répertoire
            </p>
            <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
              Les spécialités du résidanat
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Parcourez les {display.length} spécialités disponibles en Algérie. Recherchez
              par nom, domaine ou mot-clé, puis consultez les fiches et comparez
              les possibilités.
            </p>

            <SpecialtiesExplorerClient specialties={display} />
          </section>
        </main>
      </PublicShell>
  );
}
