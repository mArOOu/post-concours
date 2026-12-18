"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
        if (!response.ok) throw new Error("Failed to load questions");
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
          setError("Could not restore your saved draft.");
        }

        setDraftHydrated(true);
      } catch {
        if (active) setError("Could not load questions. Please try again.");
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
      console.error("Could not save your questionnaire draft.", storageError);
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
      setError("Could not clear the saved questionnaire draft.");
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
        throw new Error(data.error || "Failed to submit");
      }

      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        setError("Your answers were saved, but the local draft could not be cleared.");
      }
      router.push(`/results/${data.responseId}`);
    } catch {
      setError("Could not save your answers. Please try again.");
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
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:px-10">
        <div className="flex min-h-[300px] items-center justify-center">
          <p className="text-muted">Loading questions...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 lg:px-10">
      <section className="ui-surface-elevated p-8 sm:p-10 lg:p-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link href="/specialties" className="ui-button ui-button-secondary">
            Browse specialties
          </Link>
          <span className="text-sm text-muted">
            Step {currentStep} of {stepCount}
          </span>
        </div>

        <h1 className="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Residency fit questionnaire
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-muted sm:text-lg">
          Rate each statement from 1 (strongly disagree) to 5 (strongly agree).
          Your answers shape the match score.
        </p>

        <section className="mt-8" aria-label="Questionnaire progress">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium">
              {answeredCount} / {totalCount} questions answered
            </span>
            <span className="text-muted">
              Step {currentStep} of {stepCount}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Questions answered"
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
            aria-label="Questionnaire steps"
          >
            {Array.from({ length: stepCount }, (_, index) => {
              const step = index + 1;
              return (
                <button
                  key={step}
                  type="button"
                  aria-current={currentStep === step ? "step" : undefined}
                  onClick={() => setCurrentStep(step)}
                  className={`rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    currentStep === step
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border text-muted hover:border-accent hover:text-foreground"
                  }`}
                >
                  Step {step}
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
            const min = question.scaleMin ?? 1;
            const max = question.scaleMax ?? 5;
            const values = Array.from(
              { length: Math.max(0, max - min + 1) },
              (_, index) => min + index,
            );

            return (
              <fieldset key={question.id} className="ui-card p-5">
                <legend className="mb-1 flex w-full items-start justify-between gap-4 text-sm font-medium">
                  <span>
                    {question.questionText}
                  </span>
                  <span className="shrink-0 text-xs uppercase text-muted">
                    {question.category}
                  </span>
                </legend>

                <div
                  className="mt-4 flex flex-wrap justify-center gap-2 sm:gap-3"
                  role="group"
                  aria-label={`Score for: ${question.questionText}`}
                >
                  {values.map((value) => {
                    const selected = answers[question.id] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Score ${value}`}
                        aria-pressed={selected}
                        onClick={() => handleAnswer(question.id, value)}
                        className={`flex h-11 min-w-11 items-center justify-center rounded-full border px-3 font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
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
                  <span>{min} = Pas du tout d&apos;accord</span>
                  <span className="text-right">
                    {max} = Tout à fait d&apos;accord
                  </span>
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
                I have read and understand the{" "}
                <Link
                  href="/privacy"
                  className="font-semibold text-accent underline"
                >
                  privacy notice
                </Link>
                . My answers will be stored to calculate my results.
              </span>
            </label>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setCurrentStep((step) => Math.max(1, step - 1))}
            disabled={currentStep === 1}
            className="ui-button ui-button-secondary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          {!isFinalStep ? (
            <button
              type="button"
              onClick={() =>
                setCurrentStep((step) => Math.min(stepCount, step + 1))
              }
              className="ui-button ui-button-primary"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || answeredCount === 0 || !privacyAccepted}
              className="ui-button ui-button-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Saving..."
                : answeredCount === 0
                  ? "Answer at least one question"
                  : !privacyAccepted
                    ? "Accept the privacy notice"
                    : "See my results"}
            </button>
          )}
          <button
            type="button"
            onClick={handleClearAnswers}
            className="ui-button ui-button-secondary"
          >
            Clear answers
          </button>
        </div>
      </section>
    </main>
  );
}
