import Link from "next/link";
import CopyResultsLinkButton from "./CopyResultsLinkButton";
import DeleteResponseButton from "./DeleteResponseButton";
import PublicShell from "@/src/components/layout/PublicShell";
import {
  ArrowRightIcon,
  CompareIcon,
  InfoIcon,
} from "@/src/components/ui/Icons";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { getResponse } from "@/src/services/firestore/responses";
import { computeScoresWithQuestions } from "@/src/services/firestore/scoring";
import { listQuestions } from "@/src/services/firestore/questions";
import {
  getActiveScoringModel,
  listAttributeDefinitions,
} from "@/src/services/firestore/settings";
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
      const [questions, scoringModel, specialties, attributeDefinitions] =
        await Promise.all([
          listQuestions(),
          getActiveScoringModel(),
          listSpecialties(),
          listAttributeDefinitions().catch((loadError: unknown) => {
            console.error(
              "Impossible de charger les noms des dimensions.",
              loadError,
            );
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
      <main className="mx-auto w-full max-w-5xl px-5 pt-10 pb-8 sm:px-8 sm:pt-14">
        {error ? (
          <div className="ui-error-state mx-auto max-w-xl p-7 text-center">
            <h1 className="font-display text-3xl font-normal">{error}</h1>
            <p className="mt-3 text-sm opacity-90">
              Vos résultats ne sont pas disponibles pour le moment.
            </p>
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary mt-6 min-h-11 justify-center"
            >
              Refaire le test
            </Link>
          </div>
        ) : results.length === 0 ? (
          <div className="ui-empty-state mx-auto max-w-xl text-center">
            <p className="text-muted">
              Aucune spécialité ne peut être affichée pour le moment.
            </p>
            <Link
              href="/specialties"
              className="ui-button ui-button-secondary mt-5 min-h-11 justify-center"
            >
              Toutes les spécialités
            </Link>
          </div>
        ) : (
          <>
            <header className="animate-enter">
              <h1 className="font-display text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
                Les spécialités qui vous correspondent le mieux
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
                Basé sur vos réponses. Les spécialités sont classées par niveau
                d&apos;affinité avec vos critères.
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {compareTopTwoHref && (
                  <Link
                    href={compareTopTwoHref}
                    className="ui-button ui-button-primary min-h-11 w-full justify-center sm:w-auto"
                  >
                    <CompareIcon className="h-4 w-4" />
                    <span>Comparer mon top 2</span>
                  </Link>
                )}
                <CopyResultsLinkButton />
                <Link
                  href="/questionnaire"
                  className="ui-button ui-button-secondary min-h-11 w-full justify-center sm:w-auto"
                >
                  Refaire le test
                </Link>
                <Link
                  href="/specialties"
                  className="ui-button ui-button-ghost min-h-11 w-full justify-center sm:w-auto"
                >
                  Toutes les spécialités
                </Link>
              </div>
            </header>

            <div className="mt-7 flex items-start gap-3 rounded-xl border border-border bg-surface p-4 text-sm leading-6 text-muted">
              <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p>
                <strong className="font-semibold text-foreground">
                  Version bêta :
                </strong>{" "}
                un outil d&apos;orientation construit avec des avis de
                résidents, assistants et spécialistes algériens. Ce n&apos;est
                pas un verdict — lisez les fiches et parlez à vos aînés avant de
                choisir.
              </p>
            </div>

            <section
              className="mt-8 space-y-4"
              aria-label="Vos trois premiers choix"
            >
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
                    className={`ui-card p-6 ${
                      index === 0 ? "border-accent/40" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-subtle font-mono text-xs font-semibold tabular-nums text-foreground">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <h2 className="font-display text-2xl font-normal text-foreground sm:text-3xl">
                            {result.specialtyName}
                          </h2>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getEvidenceBadgeClass(evidence.tone)}`}
                            >
                              {evidence.label} · {evidence.countLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-start gap-1 sm:items-end">
                        <span
                          className={`ui-score-badge border text-xs font-semibold ${getMatchTierBadgeClass(tier.tone)}`}
                          aria-label={`${tier.label} (${result.matchScore} %)`}
                        >
                          {tier.label}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-muted">
                          {result.matchScore} %
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-x-8 gap-y-4 md:grid-cols-2">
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
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                              <h3 className="font-medium text-foreground">
                                {label}
                              </h3>
                              <span className="font-mono text-xs tabular-nums text-muted">
                                Vous {formatScore(attribute.preference)} · Spé{" "}
                                {formatScore(attribute.score)}
                              </span>
                            </div>
                            <div
                              className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-subtle"
                              role="progressbar"
                              aria-label={`Correspondance pour ${label}`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(alignmentWidth)}
                            >
                              <div
                                className={`h-full rounded-full ${
                                  notableGap
                                    ? "bg-[var(--warning)]"
                                    : "bg-accent"
                                }`}
                                style={{ width: `${alignmentWidth}%` }}
                              />
                            </div>
                            {strongMatch && (
                              <p className="mt-1 text-xs font-medium text-[var(--status-success-fg)]">
                                Point fort
                              </p>
                            )}
                            {notableGap && (
                              <p className="mt-1 text-xs font-medium text-[var(--status-warning-fg)]">
                                Écart à noter
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2.5 border-t border-border pt-4">
                      <Link
                        href={`/specialties/${result.specialtySlug}`}
                        className="ui-button ui-button-primary min-h-10 justify-center px-5 text-xs"
                      >
                        <span>Voir la fiche</span>
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/compare?left=${encodeURIComponent(result.specialtySlug)}`}
                        className="ui-button ui-button-secondary min-h-10 justify-center px-5 text-xs"
                      >
                        <CompareIcon className="h-3.5 w-3.5" />
                        <span>Comparer</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </section>

            {otherResults.length > 0 && (
              <details className="ui-card mt-6 overflow-hidden">
                <summary className="min-h-14 cursor-pointer px-6 py-4 text-sm font-semibold text-foreground hover:bg-surface-subtle">
                  Voir les autres spécialités ({otherResults.length})
                </summary>
                <ol className="divide-y divide-border border-t border-border px-6">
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
                        className="flex flex-wrap items-center gap-3 py-3.5"
                      >
                        <span className="w-10 shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">
                          #{index + 4}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/specialties/${result.specialtySlug}`}
                            className="inline-flex min-h-9 items-center font-medium text-foreground hover:text-accent"
                          >
                            {result.specialtyName}
                          </Link>
                          <p className="text-xs text-muted">
                            {evidence.label} · {evidence.countLabel}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-0.5">
                          <span
                            className={`ui-score-badge border px-3 py-1 text-xs font-semibold ${getMatchTierBadgeClass(tier.tone)}`}
                            aria-label={`${tier.label} (${result.matchScore} %)`}
                          >
                            {tier.label}
                          </span>
                          <span className="font-mono text-xs tabular-nums text-muted">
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
      </main>
    </PublicShell>
  );
}
