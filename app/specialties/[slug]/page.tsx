import Link from "next/link";
import { notFound } from "next/navigation";
import PublicShell from "@/src/components/layout/PublicShell";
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
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
          <div className="mb-6 flex flex-wrap gap-3">
            <Link
              href="/specialties"
              className="ui-button ui-button-secondary min-h-12"
            >
              ← Retour aux spécialités
            </Link>
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary min-h-12"
            >
              Faire le test
            </Link>
          </div>

          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Fiche de spécialité
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            {specialty.name}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {getSpecialtyCategoryLabel(specialty.category)}
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <section>
              <h2 className="text-lg font-semibold">En bref</h2>
              <p className="mt-2 leading-relaxed text-muted">
                {specialty.overview}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">Une journée type</h2>
              <p className="mt-2 leading-relaxed text-muted">
                {specialty.typicalDay}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">Le résidanat</h2>
              <p className="mt-2 leading-relaxed text-muted">
                {specialty.residency}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold">Mots-clés</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {(specialty.keywords ?? []).map((keyword) => (
                  <span key={keyword} className="ui-chip">
                    {keyword}
                  </span>
                ))}
              </div>
            </section>
          </div>

          {specialty.commonDiseases && specialty.commonDiseases.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold">
                Pathologies fréquentes
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {specialty.commonDiseases.map((disease) => (
                  <span key={disease} className="ui-chip">
                    {disease}
                  </span>
                ))}
              </div>
            </section>
          )}

          {((specialty.pros?.length ?? 0) > 0 ||
            (specialty.cons?.length ?? 0) > 0) && (
            <section className="mt-8 grid gap-4 sm:grid-cols-2">
              <section>
                <h2 className="text-lg font-semibold text-emerald-700">
                  Points forts
                </h2>
                <ul className="mt-2 space-y-1">
                  {(specialty.pros ?? []).map((pro) => (
                    <li
                      key={pro}
                      className="flex items-start gap-2 text-sm text-muted"
                    >
                      <span className="mt-0.5 text-emerald-600">+</span>
                      {pro}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-red-700">
                  Points faibles
                </h2>
                <ul className="mt-2 space-y-1">
                  {(specialty.cons ?? []).map((con) => (
                    <li
                      key={con}
                      className="flex items-start gap-2 text-sm text-muted"
                    >
                      <span className="mt-0.5 text-red-500">−</span>
                      {con}
                    </li>
                  ))}
                </ul>
              </section>
            </section>
          )}

          <section className="mt-10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">
                  Profil de la spécialité
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Repères indicatifs sur une échelle de 1 à 5.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="ui-chip">{scoreSource}</span>
                {approvedCount > 0 && (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${getEvidenceBadgeClass(evidence.tone)}`}
                  >
                    {evidence.label}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2">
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
                      <span className="font-medium">{label}</span>
                      <span className="shrink-0 text-muted">
                        {displayScore === null
                          ? "— / 5"
                          : `${Number.isInteger(displayScore) ? displayScore : displayScore.toFixed(1)} / 5`}
                      </span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-accent/15"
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

          <section className="mt-12">
            <h2 className="text-2xl font-semibold">
              Avis de résidents, assistants et spécialistes
            </h2>
            {publicTestimonials.length === 0 ? (
              <p className="ui-card mt-4 p-5 text-sm leading-relaxed text-muted">
                {approvedCount > 0
                  ? `${approvedCount} avis terrain ont déjà contribué aux notes de cette spécialité.`
                  : "Nous recueillons actuellement des témoignages sur cette spécialité."}
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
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
                    <article key={interview.id} className="ui-card p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{metadata}</p>
                          {creditedDoctorName && (
                            <p className="mt-1 text-sm font-medium text-accent">
                              {creditedDoctorName}
                            </p>
                          )}
                        </div>
                        {rating && <span className="ui-chip">{rating} / 5</span>}
                      </div>
                      {details.length > 0 && (
                        <dl className="mt-4 space-y-3">
                          {details.map((detail) => (
                            <div key={detail.key}>
                              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                                {detail.label}
                              </dt>
                              <dd className="mt-1 whitespace-pre-line text-sm leading-relaxed">
                                {detail.text}
                              </dd>
                              {detail.originalText && (
                                <p className="mt-1 whitespace-pre-line text-xs font-light italic leading-relaxed text-muted/75">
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

            <div className="ui-card mt-5 flex flex-col gap-4 border-accent/25 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-semibold">
                  Vous êtes résident, assistant ou spécialiste ?
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Partagez votre expérience terrain en {specialty.name} (5
                  minutes, anonyme) pour aider les étudiants après le concours.
                </p>
              </div>
              <a
                href={RESIDENT_SURVEY_FORM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ui-button ui-button-primary min-h-12 shrink-0 justify-center"
              >
                Partager mon avis
              </a>
            </div>
          </section>

          {relatedFaqs.length > 0 && (
            <section className="mt-12">
              <h2 className="text-2xl font-semibold">
                Questions fréquentes
              </h2>
              <div className="mt-4 space-y-3">
                {relatedFaqs.map((faq) => (
                  <details key={faq.id} className="ui-card p-5">
                    <summary className="min-h-12 cursor-pointer py-2 font-semibold">
                      {faq.question}
                    </summary>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/compare?left=${specialty.slug}`}
              className="ui-button ui-button-secondary min-h-12 justify-center"
            >
              Comparer avec une autre spécialité
            </Link>
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary min-h-12 justify-center"
            >
              Faire le test
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
