import Link from "next/link";
import CopyResultsLinkButton from "./CopyResultsLinkButton";
import DeleteResponseButton from "./DeleteResponseButton";
import PublicShell from "@/src/components/layout/PublicShell";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { getResponse } from "@/src/services/firestore/responses";
import { computeScoresWithQuestions } from "@/src/services/firestore/scoring";
import { listQuestions } from "@/src/services/firestore/questions";
import { getActiveScoringModel, listAttributeDefinitions } from "@/src/services/firestore/settings";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { getMatchTier, getMatchTierBadgeClass } from "@/src/utils/matchLabels";
import {
  getEvidenceBadgeClass,
  getEvidenceLevel,
} from "@/src/utils/evidence";

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ responseId: string }>;
}) {
  const { responseId } = await params;

  let results: Awaited<ReturnType<typeof computeScoresWithQuestions>> = [];
  let error: string | null = null;
  let attributeLabelMap: Record<string, string> = Object.fromEntries(
    CANONICAL_ATTRIBUTES.map((attribute) => [attribute.id, attribute.name]),
  );
  const reviewCountBySlug = new Map<string, number>();

  try {
    const response = await getResponse(responseId);
    if (!response) {
      error = "Résultats introuvables";
    } else {
      const [
        questions,
        scoringModel,
        specialties,
        attributeDefinitions,
      ] = await Promise.all([
        listQuestions(),
        getActiveScoringModel(),
        listSpecialties(),
        listAttributeDefinitions().catch((loadError: unknown) => {
          console.error("Impossible de charger les noms des dimensions.", loadError);
          return [];
        }),
      ]);

      attributeLabelMap = {
        ...attributeLabelMap,
        ...Object.fromEntries(
          attributeDefinitions
            .filter((attribute) => attribute.active)
            .map((attribute) => [attribute.id, attribute.name]),
        ),
      };

      if (!scoringModel) {
        error = "Les résultats ne peuvent pas être calculés pour le moment.";
      } else {
        for (const specialty of specialties) {
          if (specialty.active === false) continue;
          const count = specialty.residentInterviewIds?.length ?? 0;
          reviewCountBySlug.set(specialty.slug, count);
          reviewCountBySlug.set(specialty.id, count);
        }
        results = computeScoresWithQuestions(
          response.answers,
          scoringModel,
          specialties
            .filter((specialty) => specialty.active !== false)
            .map((specialty) => ({
              id: specialty.id,
              name: specialty.name,
              slug: specialty.slug,
              attributeScores: specialty.attributeScores,
            })),
          questions,
        );
      }
    }
  } catch {
    error = "Impossible de charger vos résultats.";
  }

  const compareTopTwoHref =
    results.length >= 2
      ? `/compare?left=${encodeURIComponent(results[0].specialtySlug)}&right=${encodeURIComponent(results[1].specialtySlug)}`
      : null;
  const featuredResults = results.slice(0, 3);
  const otherResults = results.slice(3);

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="ui-surface-elevated p-5 sm:p-10 lg:p-12">
          <div className="mb-8 grid gap-3 sm:flex sm:flex-wrap">
            <Link
              href="/questionnaire"
              className="ui-button ui-button-secondary min-h-12 w-full justify-center sm:w-auto"
            >
              Refaire le test
            </Link>
            <Link
              href="/specialties"
              className="ui-button ui-button-secondary min-h-12 w-full justify-center sm:w-auto"
            >
              Toutes les spécialités
            </Link>
            <div className="w-full sm:w-auto">
              <CopyResultsLinkButton />
            </div>
            {compareTopTwoHref && (
              <Link
                href={compareTopTwoHref}
                className="ui-button ui-button-primary min-h-12 w-full justify-center sm:w-auto"
              >
                Comparer mon top 2
              </Link>
            )}
          </div>

          {error ? (
            <div className="rounded-lg border border-red-300 bg-red-50 p-6 text-center sm:p-8">
              <p className="text-lg font-medium text-red-700">{error}</p>
              <p className="mt-2 text-sm text-muted">
                Vos résultats ne sont pas disponibles pour le moment.
              </p>
              <Link
                href="/questionnaire"
                className="ui-button ui-button-primary mt-4 min-h-12 justify-center"
              >
                Refaire le test
              </Link>
            </div>
          ) : results.length === 0 ? (
            <div className="ui-card p-6 text-center">
              <p className="text-muted">
                Aucune spécialité ne peut être affichée pour le moment.
              </p>
              <Link
                href="/specialties"
                className="ui-button ui-button-secondary mt-4 min-h-12 justify-center"
              >
                Toutes les spécialités
              </Link>
            </div>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-muted">
                Vos résultats
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                Les spécialités qui vous correspondent le mieux
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
                Basé sur vos réponses. Les spécialités sont classées par niveau
                d&apos;affinité avec vos critères.
              </p>

              <div className="mt-5 rounded-xl border border-accent/25 bg-accent/5 p-4 text-sm leading-relaxed text-foreground/90">
                <strong className="font-semibold">Version bêta :</strong> un
                outil d&apos;orientation construit avec des avis de résidents,
                assistants et spécialistes algériens. Ce n&apos;est pas un
                verdict — lisez les fiches et parlez à vos aînés avant de
                choisir.
              </div>

              <section className="mt-8 space-y-4" aria-label="Vos trois premiers choix">
                {featuredResults.map((result, index) => {
                  const tier = getMatchTier(result.matchScore);
                  const evidence = getEvidenceLevel(
                    reviewCountBySlug.get(result.specialtySlug) ??
                      reviewCountBySlug.get(result.specialtyId) ??
                      0,
                  );
                  return (
                  <article
                    key={result.specialtyId}
                    className={`ui-card p-5 sm:p-6 ${
                      index === 0 ? "border-accent/50" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="ui-chip shrink-0 font-semibold">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-xl font-semibold sm:text-2xl">
                            {result.specialtyName}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getEvidenceBadgeClass(evidence.tone)}`}
                            >
                              {evidence.label} · {evidence.countLabel}
                            </span>
                          </div>
                          <Link
                            href={`/specialties/${result.specialtySlug}`}
                            className="mt-1 inline-flex min-h-12 items-center text-sm font-medium text-accent hover:underline"
                          >
                            Voir la fiche
                          </Link>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`ui-score-badge border text-sm font-semibold ${getMatchTierBadgeClass(tier.tone)}`}
                          aria-label={`${tier.label} (${result.matchScore} %)`}
                        >
                          {tier.label}
                        </span>
                        <span className="text-xs text-muted">
                          {result.matchScore} %
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 space-y-4">
                      {result.topAttributes.map((attribute) => {
                        const difference = Math.abs(
                          attribute.preference - attribute.score,
                        );
                        const alignmentWidth = Math.max(
                          0,
                          Math.min(100, (1 - difference / 4) * 100),
                        );
                        const strongMatch = difference <= 1;
                        const notableGap = difference >= 2;
                        const label =
                          attributeLabelMap[attribute.attribute] ??
                          "Autre critère";

                        return (
                          <div key={attribute.attribute}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold">{label}</h3>
                              <span className="text-xs text-muted">
                                Vous : {formatScore(attribute.preference)} ·
                                Spécialité : {formatScore(attribute.score)}
                              </span>
                            </div>
                            <div
                              className="mt-2 h-2 overflow-hidden rounded-full bg-muted/20"
                              role="progressbar"
                              aria-label={`Correspondance pour ${label}`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(alignmentWidth)}
                            >
                              <div
                                className={`h-full rounded-full ${
                                  notableGap ? "bg-amber-500" : "bg-accent"
                                }`}
                                style={{ width: `${alignmentWidth}%` }}
                              />
                            </div>
                            {strongMatch && (
                              <p className="mt-1 text-xs font-semibold text-emerald-700">
                                Point fort
                              </p>
                            )}
                            {notableGap && (
                              <p className="mt-1 text-xs font-semibold text-amber-700">
                                Écart à noter
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <Link
                      href={`/compare?left=${encodeURIComponent(result.specialtySlug)}`}
                      className="ui-button ui-button-secondary mt-5 min-h-12 w-full justify-center sm:w-auto"
                    >
                      Comparer
                    </Link>
                  </article>
                  );
                })}
              </section>

              {otherResults.length > 0 && (
                <details className="ui-card mt-6 p-5">
                  <summary className="min-h-12 cursor-pointer py-3 font-semibold">
                    Voir les autres spécialités ({otherResults.length})
                  </summary>
                  <ol className="mt-2 divide-y divide-border">
                    {otherResults.map((result, index) => {
                      const tier = getMatchTier(result.matchScore);
                      const evidence = getEvidenceLevel(
                        reviewCountBySlug.get(result.specialtySlug) ??
                          reviewCountBySlug.get(result.specialtyId) ??
                          0,
                      );
                      return (
                      <li
                        key={result.specialtyId}
                        className="flex flex-wrap items-center gap-3 py-3"
                      >
                        <span className="w-10 shrink-0 text-sm font-semibold text-muted">
                          #{index + 4}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/specialties/${result.specialtySlug}`}
                            className="inline-flex min-h-10 items-center font-medium hover:text-accent"
                          >
                            {result.specialtyName}
                          </Link>
                          <p className="text-xs text-muted">
                            {evidence.label} · {evidence.countLabel}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-0.5">
                          <span
                            className={`ui-score-badge border text-xs font-semibold ${getMatchTierBadgeClass(tier.tone)}`}
                            aria-label={`${tier.label} (${result.matchScore} %)`}
                          >
                            {tier.label}
                          </span>
                          <span className="text-xs text-muted">
                            {result.matchScore} %
                          </span>
                        </div>
                      </li>
                      );
                    })}
                  </ol>
                </details>
              )}

              <DeleteResponseButton responseId={responseId} />
            </>
          )}
        </section>
      </main>
    </PublicShell>
  );
}
