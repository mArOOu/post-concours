"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";

interface Question {
  id: string;
  questionText: string;
  category: string;
  scaleMin?: number;
  scaleMax?: number;
}

interface QuestionnaireDraft {
  answers: Record<string, number>;
  privacyAccepted: boolean;
  currentStep: number;
}

const DRAFT_KEY = "medmatch_questionnaire_draft_v1";
const QUESTIONS_PER_STEP = 4;
const SCORE_VALUES = [1, 2, 3, 4, 5];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export default function QuestionnairePage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [draftRevision, setDraftRevision] = useState(0);
  const skipNextDraftWrite = useRef(false);

  useEffect(() => {
    let active = true;

    async function fetchQuestions() {
      try {
        const response = await fetch("/api/questions");
        if (!response.ok) throw new Error("Impossible de charger les questions.");
        const data: { questions?: Question[] } = await response.json();
        const loadedQuestions = (data.questions ?? [])
          .map((question) => ({
            ...question,
            scaleMin: question.scaleMin ?? 1,
            scaleMax: question.scaleMax ?? 5,
          }))
          .sort((question, other) =>
            question.id.localeCompare(other.id, undefined, { numeric: true }),
          );

        if (!active) return;

        setQuestions(loadedQuestions);
        const stepCount = Math.max(
          1,
          Math.ceil(loadedQuestions.length / QUESTIONS_PER_STEP),
        );

        try {
          const savedDraft = localStorage.getItem(DRAFT_KEY);
          if (savedDraft) {
            const draft: unknown = JSON.parse(savedDraft);
            if (isRecord(draft)) {
              const questionsById = new Map(
                loadedQuestions.map((question) => [question.id, question]),
              );
              const restoredAnswers: Record<string, number> = {};

              if (isRecord(draft.answers)) {
                for (const [questionId, value] of Object.entries(draft.answers)) {
                  const question = questionsById.get(questionId);
                  const min = question?.scaleMin ?? 1;
                  const max = question?.scaleMax ?? 5;

                  if (
                    question &&
                    typeof value === "number" &&
                    Number.isInteger(value) &&
                    value >= min &&
                    value <= max
                  ) {
                    restoredAnswers[questionId] = value;
                  }
                }
              }

              const savedStep =
                typeof draft.currentStep === "number" &&
                Number.isInteger(draft.currentStep)
                  ? draft.currentStep
                  : 1;

              setAnswers(restoredAnswers);
              setPrivacyAccepted(draft.privacyAccepted === true);
              setCurrentStep(Math.min(Math.max(1, savedStep), stepCount));
            }
          }
        } catch {
          setError("Impossible de récupérer votre brouillon enregistré.");
        }

        setDraftHydrated(true);
      } catch {
        if (active) {
          setError("Impossible de charger les questions. Veuillez réessayer.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchQuestions();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!draftHydrated) return;
    if (skipNextDraftWrite.current) {
      skipNextDraftWrite.current = false;
      return;
    }

    try {
      const draft: QuestionnaireDraft = {
        answers,
        privacyAccepted,
        currentStep,
      };
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify(draft),
      );
    } catch (storageError) {
      console.error("Impossible d’enregistrer le brouillon du test.", storageError);
    }
  }, [answers, currentStep, draftHydrated, draftRevision, privacyAccepted]);

  const handleAnswer = (questionId: string, value: number) => {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
  };

  const handleClearAnswers = () => {
    setError(null);
    skipNextDraftWrite.current = true;
    setAnswers({});
    setPrivacyAccepted(false);
    setCurrentStep(1);

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      setError("Impossible d’effacer le brouillon enregistré.");
    }

    setDraftRevision((revision) => revision + 1);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, privacyAccepted }),
      });
      const data: { error?: string; responseId?: string } = await response.json();
      if (!response.ok || !data.responseId) {
        throw new Error(data.error || "Impossible d'enregistrer vos réponses.");
      }

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        setError("Vos réponses sont enregistrées, mais le brouillon n’a pas pu être effacé.");
      }
      router.push(`/results/${data.responseId}`);
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message
          ? submitError.message
          : "Impossible d'enregistrer vos réponses. Veuillez réessayer.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const totalCount = questions.length;
  const stepCount = Math.max(
    1,
    Math.ceil(totalCount / QUESTIONS_PER_STEP),
  );
  const isFinalStep = currentStep === stepCount;
  const currentQuestions = questions.slice(
    (currentStep - 1) * QUESTIONS_PER_STEP,
    currentStep * QUESTIONS_PER_STEP,
  );

  if (loading) {
    return (
      <PublicShell>
        <main className="mx-auto flex min-h-[50vh] w-full max-w-6xl items-center justify-center px-5 py-8 sm:px-8 lg:px-10">
          <p className="text-muted">Chargement des questions...</p>
        </main>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
      <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/specialties"
            className="ui-button ui-button-secondary min-h-12"
          >
            Toutes les spécialités
          </Link>
          <span className="text-sm text-muted">
            Étape {currentStep} sur {stepCount}
          </span>
        </div>

        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Trouver ma spécialité
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-muted sm:text-lg">
          Indiquez ce qui compte pour vous de 1 (pas du tout) à 5 (tout à fait).
        </p>

        <section className="mt-8" aria-label="Progression du test">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">
              {answeredCount} / {totalCount} réponses
            </span>
            <span className="text-muted">
              Étape {currentStep} sur {stepCount}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Questions répondues"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={answeredCount}
            className="h-2 overflow-hidden rounded-full bg-accent/15"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width]"
              style={{
                width: `${totalCount === 0 ? 0 : (answeredCount / totalCount) * 100}%`,
              }}
            />
          </div>
          <nav
            className="mt-4 flex flex-wrap gap-2"
            aria-label="Étapes du test"
          >
            {Array.from({ length: stepCount }, (_, index) => {
              const step = index + 1;
              return (
                <button
                  key={step}
                  type="button"
                  aria-current={currentStep === step ? "step" : undefined}
                  onClick={() => setCurrentStep(step)}
                  className={`min-h-12 rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    currentStep === step
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-muted hover:border-accent hover:text-foreground"
                  }`}
                >
                  Étape {step}
                </button>
              );
            })}
          </nav>
        </section>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-6 space-y-5">
          {currentQuestions.map((question) => {
            return (
              <fieldset key={question.id} className="ui-card p-5">
                <legend className="mb-1 flex w-full items-start gap-4 text-sm font-medium">
                  <span>
                    {question.questionText}
                  </span>
                </legend>

                <div
                  className="mt-4 grid grid-cols-5 gap-2"
                  role="group"
                  aria-label={`Votre réponse : ${question.questionText}`}
                >
                  {SCORE_VALUES.map((value) => {
                    const selected = answers[question.id] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Note ${value}`}
                        aria-pressed={selected}
                        onClick={() => handleAnswer(question.id, value)}
                        className={`flex h-12 min-h-12 w-full min-w-0 items-center justify-center rounded-lg border font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          selected
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background text-foreground hover:border-accent hover:bg-accent/10"
                        }`}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex justify-between gap-4 text-xs text-muted sm:text-sm">
                  <span>1 · Pas du tout</span>
                  <span className="text-right">5 · Tout à fait</span>
                </div>
              </fieldset>
            );
          })}
        </div>

        {isFinalStep && (
          <div className="mt-8">
            <label className="flex items-start gap-3 text-sm leading-6 text-muted sm:max-w-xl">
              <input
                type="checkbox"
                checked={privacyAccepted}
                onChange={(event) => setPrivacyAccepted(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-border bg-white"
              />
              <span>
                J&apos;ai lu la{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-accent underline"
                >
                  politique de confidentialité
                </Link>
                {" "}et j&apos;accepte l&apos;enregistrement anonyme de mes
                réponses pour calculer mes résultats.
              </span>
            </label>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setCurrentStep((step) => Math.max(1, step - 1))}
            disabled={currentStep === 1}
            className="ui-button ui-button-secondary min-h-12 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Précédent
          </button>
          {!isFinalStep ? (
            <button
              type="button"
              onClick={() =>
                setCurrentStep((step) => Math.min(stepCount, step + 1))
              }
              className="ui-button ui-button-primary min-h-12"
            >
              Suivant
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || answeredCount === 0 || !privacyAccepted}
              className="ui-button ui-button-primary min-h-12 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Enregistrement..."
                : "Voir mes résultats"}
            </button>
          )}
          <button
            type="button"
            onClick={handleClearAnswers}
            className="ui-button ui-button-secondary min-h-12"
          >
            Effacer mes réponses
          </button>
        </div>
      </section>
      </main>
    </PublicShell>
  );
}
