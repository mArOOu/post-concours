import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { ArrowRightIcon } from "@/src/components/ui/Icons";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";
import { listInterviews } from "@/src/services/firestore/interviews";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

export const revalidate = 3600;

const preferredSlugs = [
  "anesthesie-reanimation",
  "radiologie",
  "cardiologie",
  "dermatologie",
  "pediatrie",
  "chirurgie-generale",
];

const previewDimensions = [
  "lifestyle",
  "emergencies",
  "procedures",
  "jobDemand",
] as const;

const processSteps = [
  {
    title: "Répondez à 12 questions",
    description:
      "Votre rythme souhaité, rapport aux gardes, gestes techniques, contact patient et projet professionnel.",
  },
  {
    title: "Obtenez un classement clair",
    description:
      "Des niveaux d'affinité lisibles et le niveau de confiance derrière chaque spécialité.",
  },
  {
    title: "Comparez avec le terrain",
    description:
      "Consultez les fiches, les comparatifs 12 critères et les retours anonymisés de résidents et spécialistes.",
  },
];

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export default async function Home() {
  const [specialties, interviews] = await Promise.all([
    listSpecialties().catch((error: unknown) => {
      console.error("Impossible de charger les spécialités.", error);
      return [];
    }),
    listInterviews().catch((error: unknown) => {
      console.error("Impossible de charger les avis terrain.", error);
      return [];
    }),
  ]);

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

  const approvedCount = interviews.filter(
    (item) => item.approvalStatus === "approved",
  ).length;
  const coveredSpecialtyCount = new Set(
    interviews
      .filter((item) => item.approvalStatus === "approved")
      .map((item) => item.residentInfo?.specialtyId)
      .filter((id): id is string => Boolean(id)),
  ).size;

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

  const previewSpecialty =
    [...availableSpecialties].sort((a, b) => {
      const countA =
        "residentInterviewIds" in a ? a.residentInterviewIds?.length ?? 0 : 0;
      const countB =
        "residentInterviewIds" in b ? b.residentInterviewIds?.length ?? 0 : 0;
      return countB - countA;
    })[0] ?? availableSpecialties[0];

  const previewReviewCount =
    previewSpecialty && "residentInterviewIds" in previewSpecialty
      ? previewSpecialty.residentInterviewIds?.length ?? 0
      : 0;
  const previewCanonical = ALGERIAN_SPECIALTIES.find(
    (item) => item.slug === previewSpecialty?.slug,
  );
  const previewScores: Record<string, number> = {
    ...(previewCanonical?.attributeScores ?? {}),
    ...(previewSpecialty?.attributeScores ?? {}),
  };

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 pt-10 pb-8 sm:px-8 sm:pt-16 lg:pt-20">
        <section className="grid items-start gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
          <div className="animate-enter">
            <h1 className="font-display text-balance text-[2.6rem] font-normal tracking-[-0.03em] text-foreground sm:text-6xl lg:text-[4rem]">
              Trouvez la spécialité qui correspond vraiment à votre vie.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Un test de 2 minutes pour comparer les{" "}
              {availableSpecialties.length} spécialités du résidanat algérien
              selon vos priorités et les retours réels du terrain.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/questionnaire"
                className="ui-button ui-button-primary min-h-12 w-full justify-center px-6 sm:w-auto"
              >
                <span>Commencer le test</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="/specialties"
                className="ui-button ui-button-secondary min-h-12 w-full justify-center px-6 sm:w-auto"
              >
                Explorer les spécialités
              </Link>
            </div>

            <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-border border-t border-border pt-6">
              <div className="pr-4">
                <dt className="text-xs text-muted">Spécialités</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {availableSpecialties.length}
                </dd>
              </div>
              <div className="px-4">
                <dt className="text-xs text-muted">Avis terrain</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {approvedCount}
                </dd>
              </div>
              <div className="pl-4">
                <dt className="text-xs text-muted">Couvertes</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {coveredSpecialtyCount}
                </dd>
              </div>
            </dl>
          </div>

          {previewSpecialty && (
            <aside className="ui-card animate-enter p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted">
                    {getSpecialtyCategoryLabel(previewSpecialty.category)}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-normal text-foreground">
                    {previewSpecialty.name}
                  </h2>
                </div>
                <span className="ui-chip shrink-0 tabular-nums">
                  {previewReviewCount > 0
                    ? `${previewReviewCount} avis`
                    : "Estimation"}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {previewDimensions.map((dimId) => {
                  const attr = CANONICAL_ATTRIBUTES.find(
                    (item) => item.id === dimId,
                  );
                  const rawScore = previewScores[dimId] ?? 3;
                  const value = Math.max(1, Math.min(5, rawScore));
                  return (
                    <div key={dimId}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                        <span className="text-foreground/90">
                          {attr?.name ?? dimId}
                        </span>
                        <span className="font-mono text-xs font-medium tabular-nums text-muted">
                          {formatScore(value)} / 5
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${(value / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm">
                <span className="text-muted">Aperçu d&apos;une fiche réelle</span>
                <Link
                  href={`/specialties/${previewSpecialty.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline"
                >
                  <span>Lire</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </div>
            </aside>
          )}
        </section>

        <section
          className="mt-20 border-y border-border py-10 sm:mt-24"
          aria-label="Comment fonctionne l'orientation"
        >
          <div className="grid gap-8 md:grid-cols-3 md:divide-x md:divide-border">
            {processSteps.map((step, index) => (
              <div
                key={step.title}
                className={index > 0 ? "md:pl-8" : "md:pr-4"}
              >
                <h2 className="text-base font-semibold tracking-[-0.01em] text-foreground">
                  {step.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-20 sm:mt-24">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-3xl font-normal text-foreground sm:text-4xl">
              Spécialités les plus consultées
            </h2>
            <Link
              href="/specialties"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              <span>Voir les {availableSpecialties.length} spécialités</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularSpecialties.map((specialty) => {
              const reviewCount =
                "residentInterviewIds" in specialty
                  ? specialty.residentInterviewIds?.length ?? 0
                  : 0;
              return (
                <Link
                  key={specialty.id}
                  href={`/specialties/${specialty.slug}`}
                  className="ui-card has-hover group flex h-full flex-col justify-between p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted">
                      <span>{getSpecialtyCategoryLabel(specialty.category)}</span>
                      {reviewCount > 0 && (
                        <span className="font-mono tabular-nums text-accent">
                          {reviewCount} avis
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-lg font-semibold tracking-[-0.015em] text-foreground group-hover:text-accent">
                      {specialty.name}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {specialty.shortSummary ??
                        ALGERIAN_SPECIALTIES.find(
                          (item) => item.slug === specialty.slug,
                        )?.shortSummary ??
                        "Fiche en cours de rédaction."}
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors group-hover:text-accent">
                    <span>Voir la fiche</span>
                    <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
