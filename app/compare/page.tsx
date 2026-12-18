import Link from "next/link";
import CompareClient from "./CompareClient";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";
import { listAttributeDefinitions } from "@/src/services/firestore/settings";
import { listSpecialties } from "@/src/services/firestore/specialties";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ left?: string; right?: string }>;
}) {
  const { left, right } = await searchParams;

  const [specialties, attributeDefinitions] = await Promise.all([
    listSpecialties().catch((error: unknown) => {
      console.error("Could not load specialties for comparison.", error);
      return [];
    }),
    listAttributeDefinitions().catch((error: unknown) => {
      console.error("Could not load comparison dimensions.", error);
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
      attributeScores: {
        ...(canonical?.attributeScores ?? {}),
        ...(specialty.attributeScores ?? {}),
      },
    };
  });

  const canonicalAttributeOrder = new Map<string, number>(
    CANONICAL_ATTRIBUTES.map((attribute, index) => [attribute.id, index]),
  );
  const activeAttributes = attributeDefinitions
    .filter((attribute) => attribute.active)
    .sort(
      (attribute, other) =>
        (canonicalAttributeOrder.get(attribute.id) ?? Number.MAX_SAFE_INTEGER) -
        (canonicalAttributeOrder.get(other.id) ?? Number.MAX_SAFE_INTEGER),
    )
    .map(({ id, name }) => ({ id, name }));
  const attributes =
    activeAttributes.length > 0
      ? activeAttributes
      : CANONICAL_ATTRIBUTES.map(({ id, name }) => ({ id, name }));

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:px-10">
      <section className="ui-surface-elevated p-8 sm:p-10 lg:p-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/specialties" className="ui-button ui-button-secondary">
            Browse specialties
          </Link>
          <Link href="/questionnaire" className="ui-button ui-button-primary">
            Get my match
          </Link>
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-muted">
          Specialty comparison
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Compare two specialties side by side.
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-muted sm:text-lg">
          Comparez les 12 dimensions du profil : équilibre et charge de gardes,
          stress, urgences, gestes techniques, suivi, contact patient,
          complexité diagnostique, installation en privé, revenus, débouchés et
          qualité de formation.
        </p>
        <CompareClient
          specialties={compareSpecialties}
          attributes={attributes}
          initialLeftSlug={left}
          initialRightSlug={right}
        />
      </section>
    </main>
  );
}
