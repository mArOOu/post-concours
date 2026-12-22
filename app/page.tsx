import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { ALGERIAN_SPECIALTIES } from "@/src/constants/medmatchData";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

export const revalidate = 3600;

const preferredSlugs = [
  "cardiologie",
  "radiologie",
  "dermatologie",
  "pediatrie",
  "anesthesie-reanimation",
  "chirurgie-generale",
];

const steps = [
  {
    title: "1. Répondez à 12 questions",
    description:
      "Vos priorités sur les gardes, la pratique, le contact patient et l'équilibre de vie.",
  },
  {
    title: "2. Découvrez vos meilleurs choix",
    description:
      "Un classement clair des spécialités qui collent le plus à votre profil.",
  },
  {
    title: "3. Comparez et lisez les avis",
    description:
      "Consultez les fiches, comparez deux spécialités côte à côte et lisez les retours du terrain.",
  },
];

export default async function Home() {
  let specialties: Awaited<ReturnType<typeof listSpecialties>> = [];
  try {
    specialties = await listSpecialties();
  } catch (error) {
    console.error("Impossible de charger les spécialités.", error);
  }

  const activeSpecialties = specialties.filter(
    (specialty) => specialty.active !== false,
  );
  const activeIds = new Set(
    activeSpecialties.flatMap((specialty) => [specialty.id, specialty.slug]),
  );
  const availableSpecialties =
    activeSpecialties.length > 0
      ? [
          ...activeSpecialties,
          ...ALGERIAN_SPECIALTIES.filter(
            (specialty) =>
              !activeIds.has(specialty.id) && !activeIds.has(specialty.slug),
          ),
        ]
      : ALGERIAN_SPECIALTIES;
  const preferred = preferredSlugs.flatMap((slug) => {
    const specialty = availableSpecialties.find(
      (item) => item.slug === slug || item.id === slug,
    );
    return specialty ? [specialty] : [];
  });
  const preferredIds = new Set(preferred.map((specialty) => specialty.id));
  const popularSpecialties = [
    ...preferred,
    ...availableSpecialties
      .filter((specialty) => !preferredIds.has(specialty.id))
      .sort((a, b) => a.name.localeCompare(b.name, "fr")),
  ].slice(0, 6);

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="ui-chip min-h-12">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
              Orientation post-concours · Algérie
            </p>
            <h1 className="mt-6 max-w-4xl text-balance text-4xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl lg:text-6xl">
              Trouvez la spécialité qui correspond vraiment à votre vie.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              En 2 minutes, comparez les {availableSpecialties.length} spécialités du résidanat algérien
              selon votre rythme, vos envies et la réalité du terrain.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/questionnaire"
                className="ui-button ui-button-primary min-h-12 w-full justify-center sm:w-auto"
              >
                Commencer le test (2 min)
              </Link>
              <Link
                href="/specialties"
                className="ui-button ui-button-secondary min-h-12 w-full justify-center sm:w-auto"
              >
                Explorer les {availableSpecialties.length} spécialités
              </Link>
            </div>
          </div>

          <aside className="ui-surface-elevated p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
              Un choix qui vous ressemble
            </p>
            <p className="mt-4 text-xl font-semibold leading-relaxed sm:text-2xl">
              Prenez le temps de réfléchir à votre quotidien, pas seulement au
              nom d&apos;une spécialité.
            </p>
            <p className="mt-4 text-sm leading-7 text-muted">
              Gardes, gestes, relation avec les patients, possibilités
              d&apos;installation et avis de professionnels : les repères utiles
              sont réunis au même endroit.
            </p>
          </aside>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
              Comment ça marche ?
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              Trois étapes pour y voir plus clair
            </h2>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.title} className="ui-card p-5 sm:p-6">
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 sm:mt-20">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
                Pour commencer
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
                Spécialités les plus consultées
              </h2>
            </div>
            <Link
              href="/specialties"
              className="min-h-12 inline-flex items-center font-semibold text-accent hover:underline"
            >
              Voir les {availableSpecialties.length} spécialités
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularSpecialties.map((specialty) => (
              <Link
                key={specialty.id}
                href={`/specialties/${specialty.slug}`}
                className="ui-card has-hover min-h-32 p-5"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {getSpecialtyCategoryLabel(specialty.category)}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{specialty.name}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {specialty.shortSummary ??
                    ALGERIAN_SPECIALTIES.find(
                      (item) => item.slug === specialty.slug,
                    )?.shortSummary ??
                    "Fiche en cours de rédaction."}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
