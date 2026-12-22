import { Suspense } from "react";
import CompareClient from "./CompareClient";
import PublicShell from "@/src/components/layout/PublicShell";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";
import { listAttributeDefinitions } from "@/src/services/firestore/settings";
import { listSpecialties } from "@/src/services/firestore/specialties";

export const revalidate = 3600;

export default async function ComparePage() {

  const [specialties, attributeDefinitions] = await Promise.all([
    listSpecialties().catch((error: unknown) => {
      console.error("Impossible de charger les spécialités à comparer.", error);
      return [];
    }),
    listAttributeDefinitions().catch((error: unknown) => {
      console.error("Impossible de charger les dimensions à comparer.", error);
      return [];
    }),
  ]);

  const activeSpecialties = specialties.filter(
    (specialty) => specialty.active !== false,
  );
  const specialtySource =
    activeSpecialties.length >= 2 ? activeSpecialties : ALGERIAN_SPECIALTIES;
  const canonicalBySlug = new Map(
    ALGERIAN_SPECIALTIES.map((specialty) => [specialty.slug, specialty]),
  );
  const compareSpecialties = specialtySource.map((specialty) => {
    const canonical =
      canonicalBySlug.get(specialty.slug) ?? canonicalBySlug.get(specialty.id);
    return {
      id: specialty.id,
      slug: specialty.slug,
      name: specialty.name,
      category: specialty.category,
      overview: specialty.overview,
      residency: specialty.residency,
      pros: specialty.pros ?? [],
      cons: specialty.cons ?? [],
      reviewCount:
        "residentInterviewIds" in specialty
          ? specialty.residentInterviewIds?.length ?? 0
          : 0,
      attributeScores: {
        ...(canonical?.attributeScores ?? {}),
        ...(specialty.attributeScores ?? {}),
      },
    };
  });

  const activeAttributeNames: Record<string, string> = {};
  for (const attribute of attributeDefinitions) {
    if (attribute.active) {
      activeAttributeNames[attribute.id] = attribute.name;
    }
  }
  const attributes = CANONICAL_ATTRIBUTES.map(({ id, name }) => ({
    id,
    name: activeAttributeNames[id] ?? name,
  }));

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Comparaison
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Comparer deux spécialités
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Comparez 12 aspects du quotidien : équilibre de vie, gardes,
            stress, urgences, gestes techniques, contact avec les patients et
            leurs familles, suivi des patients, complexité des diagnostics,
            revenus, installation en privé, débouchés et qualité de la
            formation.
          </p>
          <Suspense
            fallback={
              <div className="ui-card mt-8 p-6 text-center text-sm text-muted">
                Chargement du comparateur…
              </div>
            }
          >
            <CompareClient
              specialties={compareSpecialties}
              attributes={attributes}
            />
          </Suspense>
        </section>
      </main>
    </PublicShell>
  );
}
