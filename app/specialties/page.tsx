import Link from "next/link";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { ALGERIAN_SPECIALTIES } from "@/src/constants/medmatchData";
import SpecialtiesExplorerClient from "./SpecialtiesExplorerClient";

export const revalidate = 60;

export default async function SpecialtiesPage() {
  let specialties: Awaited<ReturnType<typeof listSpecialties>> = [];
  try {
    specialties = await listSpecialties();
  } catch (error) {
    console.error("Could not load specialties from Firestore.", error);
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
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:px-10">
      <section className="ui-surface-elevated p-8 sm:p-10 lg:p-12">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link href="/" className="ui-button ui-button-secondary">
            Back home
          </Link>
          <Link href="/questionnaire" className="ui-button ui-button-primary">
            Take the questionnaire
          </Link>
          <Link href="/compare" className="ui-button ui-button-secondary">
            Compare specialties
          </Link>
        </div>

        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-muted">
          Explore specialties
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Algerian residency specialties.
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-muted sm:text-lg">
          Browse the specialties available in the Algerian residency system.
          Take the questionnaire to get personalized recommendations.
        </p>

        <SpecialtiesExplorerClient specialties={display} />
      </section>
    </main>
  );
}
