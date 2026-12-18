import Link from "next/link";
import CopyResultsLinkButton from "./CopyResultsLinkButton";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { getResponse } from "@/src/services/firestore/responses";
import { computeScoresWithQuestions } from "@/src/services/firestore/scoring";
import { listQuestions } from "@/src/services/firestore/questions";
import {
  getActiveScoringModel,
  listAttributeDefinitions,
} from "@/src/services/firestore/settings";
import { listSpecialties } from "@/src/services/firestore/specialties";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ responseId: string }>;
}) {
  const { responseId } = await params;

  let results: Awaited<ReturnType<typeof computeScoresWithQuestions>> = [];
  let error: string | null = null;
  let attributeLabelMap: Record<string, string> = Object.fromEntries(
    CANONICAL_ATTRIBUTES.map((attribute) => [
      attribute.id,
      attribute.name,
    ]),
  );

  try {
    const response = await getResponse(responseId);
    if (!response) {
      error = "Response not found";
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
          console.error("Could not load attribute labels.", loadError);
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
        error = "Scoring model not found";
      } else {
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
    error = "Failed to load results";
  }

  const compareTopTwoHref =
    results.length >= 2
      ? `/compare?left=${encodeURIComponent(results[0].specialtySlug)}&right=${encodeURIComponent(results[1].specialtySlug)}`
      : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:px-10">
      <section className="ui-surface-elevated p-8 sm:p-10 lg:p-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-3">
            <Link href="/questionnaire" className="ui-button ui-button-secondary">
              Retake questionnaire
            </Link>
            <Link href="/specialties" className="ui-button ui-button-secondary">
              Browse specialties
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <CopyResultsLinkButton />
            {compareTopTwoHref && (
              <Link
                href={compareTopTwoHref}
                className="ui-button ui-button-primary"
              >
                Compare top 2
              </Link>
            )}
          </div>
        </div>

        {error ? (
          <div className="rounded-lg border border-red-300 bg-red-50 p-8 text-center">
            <p className="text-lg font-medium text-red-700">{error}</p>
            <p className="mt-2 text-sm text-muted">
              Your data may not have loaded correctly.
            </p>
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary mt-4"
            >
              Try again
            </Link>
          </div>
        ) : results.length === 0 ? (
          <div className="flex min-h-[200px] items-center justify-center">
            <p className="text-muted">Computing results...</p>
          </div>
        ) : (
          <>
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-muted">
              Your results
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
              Your residency match snapshot
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-8 text-muted sm:text-lg">
              Based on your answers, here are the specialties that best match
              your preferences. Scores are relative — the higher the better.
            </p>

            <div className="mt-8 space-y-4">
              {results.map((result) => (
                <article key={result.specialtyId} className="ui-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <Link
                        href={`/specialties/${result.specialtySlug}`}
                        className="hover:text-accent"
                      >
                        <h2 className="text-xl font-semibold">
                          {result.specialtyName}
                        </h2>
                      </Link>
                      <div className="mt-2 space-y-2">
                        {result.topAttributes.map((attribute) => {
                          const difference = Math.abs(
                            attribute.preference - attribute.score,
                          );
                          const alignmentWidth = Math.max(
                            0,
                            Math.min(100, (1 - difference / 4) * 100),
                          );
                          const formattedScore = Number.isInteger(attribute.score)
                            ? String(attribute.score)
                            : attribute.score.toFixed(1);
                          const isStrongAlignment = difference <= 1;
                          const isTradeOff = difference >= 2;

                          return (
                            <div
                              key={attribute.attribute}
                              className="text-sm text-muted"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p>
                                  <span className="text-xs uppercase tracking-wider">
                                    {attributeLabelMap[attribute.attribute] ??
                                      attribute.attribute}
                                    :
                                  </span>{" "}
                                  You: {attribute.preference} / Specialty:{" "}
                                  {formattedScore}
                                </p>
                              </div>
                              <div className="mt-1.5 h-1.5 max-w-xs overflow-hidden rounded-full bg-muted/20">
                                <div
                                  className={`h-full rounded-full ${
                                    isTradeOff ? "bg-amber-500" : "bg-accent"
                                  }`}
                                  style={{ width: `${alignmentWidth}%` }}
                                />
                              </div>
                              {isStrongAlignment && (
                                <span className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-emerald-700">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-emerald-600"
                                  />
                                  Strong alignment
                                </span>
                              )}
                              {isTradeOff && (
                                <span className="mt-1 inline-flex items-center gap-2 text-xs font-medium text-amber-700">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-amber-600"
                                  />
                                  Trade-off: your preference differs by{" "}
                                  {difference.toFixed(1)} points.
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <span className="ui-score-badge">{result.matchScore}%</span>
                  </div>
                  <div className="mt-4">
                    <Link
                      href={`/compare?left=${encodeURIComponent(result.specialtySlug)}`}
                      className="ui-button ui-button-secondary"
                    >
                      Compare
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 flex gap-3">
              <Link
                href="/questionnaire"
                className="ui-button ui-button-secondary"
              >
                Retake questionnaire
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
