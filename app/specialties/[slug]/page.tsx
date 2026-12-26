import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell from "@/src/components/layout/PublicShell";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CompareIcon,
  ExternalLinkIcon,
} from "@/src/components/ui/Icons";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
  RESIDENT_SURVEY_FORM_URL,
} from "@/src/constants/medmatchData";
import { listFaqs } from "@/src/services/firestore/faq";
import { listInterviews } from "@/src/services/firestore/interviews";
import { listAttributeDefinitions } from "@/src/services/firestore/settings";
import {
  getSpecialtyBySlug,
  type SpecialtyRecord,
} from "@/src/services/firestore/specialties";
import {
  getEvidenceBadgeClass,
  getEvidenceLevel,
} from "@/src/utils/evidence";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

export const revalidate = 3600;

function normalizeConsent(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function isStrictAnonymous(consentChoice: unknown): boolean {
  return normalizeConsent(consentChoice).startsWith("non");
}

function hasWrittenFeedback(answers?: Record<string, unknown>): boolean {
  if (!answers) return false;
  return ["typicalDay", "pros", "cons", "whoShouldAvoid", "advice"].some(
    (key) => getDisplayText(answers[key]) !== null,
  );
}

function allowsCreditedName(consentChoice: unknown): boolean {
  const norm = normalizeConsent(consentChoice);
  if (!norm) return true;
  return norm.includes("prenom") || norm.includes("initiales");
}

function getDisplayText(value: unknown): string | null {
  if (typeof value === "string") {
    const text = value.trim();
    return text.length > 0 ? text : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (Array.isArray(value)) {
    const values = value
      .map(getDisplayText)
      .filter((text): text is string => text !== null);
    return values.length > 0 ? values.join(", ") : null;
  }
  return null;
}

export default async function SpecialtyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let specialty: SpecialtyRecord | (typeof ALGERIAN_SPECIALTIES)[number] | null =
    null;

  try {
    specialty = await getSpecialtyBySlug(slug);
  } catch (error) {
    console.error(`Impossible de charger la spécialité "${slug}".`, error);
  }

  if (!specialty) {
    specialty =
      ALGERIAN_SPECIALTIES.find((item) => item.slug === slug) ?? null;
  }
  if (!specialty || specialty.active === false) {
    notFound();
  }

  const [attributeDefinitions, interviews, faqs] = await Promise.all([
    listAttributeDefinitions().catch((error: unknown) => {
      console.error("Impossible de charger les dimensions.", error);
      return [];
    }),
    listInterviews().catch((error: unknown) => {
      console.error("Impossible de charger les témoignages.", error);
      return [];
    }),
    listFaqs().catch((error: unknown) => {
      console.error("Impossible de charger les questions fréquentes.", error);
      return [];
    }),
  ]);

  const canonical = ALGERIAN_SPECIALTIES.find((item) => item.slug === slug);
  const attributeScores = {
    ...(canonical?.attributeScores ?? {}),
    ...(specialty.attributeScores ?? {}),
  };
  const residentInterviewIds =
    "residentInterviewIds" in specialty
      ? specialty.residentInterviewIds ?? []
      : [];
  const faqIds = "faqIds" in specialty ? specialty.faqIds ?? [] : [];
  const approvedInterviews = interviews.filter((interview) => {
    const interviewSpecialtyId = interview.residentInfo?.specialtyId;
    return (
      interview.approvalStatus === "approved" &&
      (interviewSpecialtyId === specialty.id ||
        interviewSpecialtyId === specialty.slug ||
        residentInterviewIds.includes(interview.id))
    );
  });
  const approvedCount = approvedInterviews.length;
  const publicTestimonials = approvedInterviews.filter((interview) =>
    hasWrittenFeedback(interview.subjectiveAnswers),
  );
  const evidence = getEvidenceLevel(approvedCount);
  const scoreSource =
    approvedCount > 0
      ? `Basé sur ${approvedCount} avis terrain`
      : "source" in specialty && specialty.source === "resident-survey"
        ? "Basé sur des avis terrain"
        : "Estimation initiale";

  const relatedFaqs = faqs.filter((faq) => {
    const category = faq.category?.toLowerCase();
    return (
      faq.active !== false &&
      (faqIds.includes(faq.id) ||
        category === specialty.slug.toLowerCase() ||
        category === specialty.category.toLowerCase())
    );
  });

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 pt-8 pb-8 sm:px-8 sm:pt-12">
        <header className="animate-enter border-b border-border pb-8">
          <Link
            href="/specialties"
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Spécialités</span>
          </Link>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="font-display text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
                {specialty.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="ui-chip">
                  {getSpecialtyCategoryLabel(specialty.category)}
                </span>
                <span className="ui-chip tabular-nums">{scoreSource}</span>
                {approvedCount > 0 && (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${getEvidenceBadgeClass(evidence.tone)}`}
                  >
                    {evidence.label}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`/compare?left=${specialty.slug}`}
                className="ui-button ui-button-secondary min-h-11 justify-center"
              >
                <CompareIcon className="h-4 w-4" />
                <span>Comparer</span>
              </Link>
              <Link
                href="/questionnaire"
                className="ui-button ui-button-primary min-h-11 justify-center"
              >
                <span>Faire le test</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <section className="grid gap-8 border-b border-border py-10 sm:grid-cols-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">En bref</h2>
            <p className="mt-2.5 text-sm leading-7 text-muted sm:text-[15px]">
              {specialty.overview}
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              Une journée type
            </h2>
            <p className="mt-2.5 text-sm leading-7 text-muted sm:text-[15px]">
              {specialty.typicalDay}
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              Le résidanat
            </h2>
            <p className="mt-2.5 text-sm leading-7 text-muted sm:text-[15px]">
              {specialty.residency}
            </p>
          </div>

          {((specialty.keywords?.length ?? 0) > 0 ||
            (specialty.commonDiseases?.length ?? 0) > 0) && (
            <div className="space-y-4">
              {specialty.commonDiseases &&
                specialty.commonDiseases.length > 0 && (
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Pathologies fréquentes
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {specialty.commonDiseases.map((disease) => (
                        <span key={disease} className="ui-chip">
                          {disease}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              {(specialty.keywords?.length ?? 0) > 0 && (
                <div>
                  <h2 className="text-xs font-semibold text-muted">
                    Mots-clés
                  </h2>
                  <p className="mt-1.5 text-sm text-muted">
                    {(specialty.keywords ?? []).join(" · ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {((specialty.pros?.length ?? 0) > 0 ||
          (specialty.cons?.length ?? 0) > 0) && (
          <section className="grid gap-8 border-b border-border py-10 sm:grid-cols-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--status-success-fg)]">
                Points forts
              </h2>
              <ul className="mt-3 space-y-2.5">
                {(specialty.pros ?? []).map((pro) => (
                  <li
                    key={pro}
                    className="flex items-start gap-2.5 text-sm leading-6 text-foreground/85"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--success)]"
                    />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--status-danger-fg)]">
                Points faibles
              </h2>
              <ul className="mt-3 space-y-2.5">
                {(specialty.cons ?? []).map((con) => (
                  <li
                    key={con}
                    className="flex items-start gap-2.5 text-sm leading-6 text-foreground/85"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--danger)]"
                    />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-normal text-foreground sm:text-3xl">
                Profil de la spécialité
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Repères indicatifs sur une échelle de 1 à 5.
              </p>
            </div>
          </div>

          <div className="ui-card mt-6 grid gap-x-10 gap-y-5 p-6 sm:p-8 md:grid-cols-2">
            {CANONICAL_ATTRIBUTES.map((attribute) => {
              const score = attributeScores[attribute.id];
              const hasScore =
                typeof score === "number" && Number.isFinite(score);
              const displayScore = hasScore
                ? Math.max(1, Math.min(5, score))
                : null;
              const label =
                attributeDefinitions.find(
                  (definition) => definition.id === attribute.id,
                )?.name ?? attribute.name;
              const width = displayScore
                ? `${(displayScore / 5) * 100}%`
                : "0%";

              return (
                <div key={attribute.id}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-foreground">{label}</span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                      {displayScore === null
                        ? "— / 5"
                        : `${Number.isInteger(displayScore) ? displayScore : displayScore.toFixed(1)} / 5`}
                    </span>
                  </div>
                  <div
                    className="h-2 overflow-hidden rounded-full bg-surface-subtle"
                    role="progressbar"
                    aria-label={label}
                    aria-valuemin={1}
                    aria-valuemax={5}
                    aria-valuenow={displayScore ?? undefined}
                  >
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border-t border-border py-10">
          <h2 className="font-display text-2xl font-normal text-foreground sm:text-3xl">
            Avis de résidents, assistants et spécialistes
          </h2>

          {publicTestimonials.length === 0 ? (
            <p className="ui-empty-state mt-6 text-sm leading-relaxed text-muted">
              {approvedCount > 0
                ? `${approvedCount} avis terrain ont déjà contribué aux notes de cette spécialité.`
                : "Nous recueillons actuellement des témoignages sur cette spécialité."}
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {publicTestimonials.map((interview) => {
                const info = interview.residentInfo;
                const roleLabel =
                  info?.role === "resident"
                    ? "Résident"
                    : info?.role === "assistant"
                      ? "Assistant"
                      : info?.role === "specialist"
                        ? "Spécialiste"
                        : "Médecin";
                const answers = interview.subjectiveAnswers ?? {};
                const strictAnonymous = isStrictAnonymous(
                  answers.consentChoice,
                );
                const cleanWilaya = info?.wilaya
                  ? info.wilaya.replace(/^\d+\s*-\s*/, "").trim()
                  : null;
                const locationLabel = strictAnonymous
                  ? null
                  : info?.hospital?.trim() || cleanWilaya;
                const metadata = strictAnonymous
                  ? `${roleLabel} · Anonyme`
                  : [roleLabel, locationLabel]
                      .filter((part): part is string => Boolean(part))
                      .join(" · ");
                const showCreditedName =
                  !strictAnonymous &&
                  Boolean(info?.residentName) &&
                  (allowsCreditedName(answers.consentChoice) ||
                    info?.creditApproved === true);
                const creditedDoctorName =
                  showCreditedName && info?.residentName
                    ? /^dr\.?\s/i.test(info.residentName.trim())
                      ? info.residentName.trim()
                      : `Dr. ${info.residentName.trim()}`
                    : null;
                const rating = getDisplayText(answers.overallRating);
                const originalSubjective =
                  interview.originalSnapshot?.subjectiveAnswers ?? {};
                const details = [
                  { key: "typicalDay", label: "Journée type" },
                  { key: "pros", label: "Points forts" },
                  { key: "cons", label: "Points faibles" },
                  { key: "whoShouldAvoid", label: "Profil à éviter" },
                  { key: "advice", label: "Conseil" },
                ]
                  .map((item) => {
                    const text = getDisplayText(answers[item.key]);
                    const rawOriginal = getDisplayText(
                      originalSubjective[item.key],
                    );
                    const originalText =
                      rawOriginal &&
                      text &&
                      rawOriginal.length > 1 &&
                      rawOriginal.trim() !== text.trim()
                        ? rawOriginal
                        : null;
                    return { ...item, text, originalText };
                  })
                  .filter(
                    (
                      item,
                    ): item is {
                      key: string;
                      label: string;
                      text: string;
                      originalText: string | null;
                    } => item.text !== null,
                  );

                return (
                  <article key={interview.id} className="ui-card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
                      <div>
                        <p className="font-semibold text-foreground">
                          {metadata}
                        </p>
                        {creditedDoctorName && (
                          <p className="mt-0.5 text-sm font-medium text-accent">
                            {creditedDoctorName}
                          </p>
                        )}
                      </div>
                      {rating && (
                        <span className="ui-chip font-mono tabular-nums">
                          {rating} / 5
                        </span>
                      )}
                    </div>
                    {details.length > 0 && (
                      <dl className="mt-4 space-y-4">
                        {details.map((detail) => (
                          <div key={detail.key}>
                            <dt className="text-xs font-semibold text-muted">
                              {detail.label}
                            </dt>
                            <dd className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                              {detail.text}
                            </dd>
                            {detail.originalText && (
                              <p className="mt-1 whitespace-pre-line text-xs font-light italic leading-relaxed text-muted">
                                « {detail.originalText} »
                              </p>
                            )}
                          </div>
                        ))}
                      </dl>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <div className="ui-card mt-8 flex flex-col gap-4 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Vous êtes résident, assistant ou spécialiste ?
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Partagez votre expérience terrain en {specialty.name} (5 minutes,
                anonyme) pour aider les étudiants après le concours.
              </p>
            </div>
            <a
              href={RESIDENT_SURVEY_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-button ui-button-accent min-h-11 shrink-0 justify-center px-5"
            >
              <span>Partager mon avis</span>
              <ExternalLinkIcon className="h-4 w-4" />
            </a>
          </div>
        </section>

        {relatedFaqs.length > 0 && (
          <section className="border-t border-border py-10">
            <h2 className="font-display text-2xl font-normal text-foreground sm:text-3xl">
              Questions fréquentes
            </h2>
            <div className="mt-5 divide-y divide-border border-y border-border">
              {relatedFaqs.map((faq) => (
                <details key={faq.id} className="group py-4">
                  <summary className="min-h-11 cursor-pointer list-none font-semibold text-foreground transition-colors hover:text-accent">
                    {faq.question}
                  </summary>
                  <p className="mt-2.5 max-w-3xl text-sm leading-7 text-muted">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-8 sm:flex-row">
          <Link
            href={`/compare?left=${specialty.slug}`}
            className="ui-button ui-button-secondary min-h-12 justify-center"
          >
            <CompareIcon className="h-4 w-4" />
            <span>Comparer avec une autre spécialité</span>
          </Link>
          <Link
            href="/questionnaire"
            className="ui-button ui-button-primary min-h-12 justify-center"
          >
            <span>Faire le test</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
