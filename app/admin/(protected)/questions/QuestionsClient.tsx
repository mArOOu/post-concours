"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon } from "@/src/components/ui/Icons";
import QuestionForm from "./QuestionForm";
import { deleteQuestionAction } from "./questionsActions";

type QuestionRecord = {
  id: string;
  text?: string;
  questionText?: string;
  category?: string;
  traitIds?: string[];
  scaleMin?: number;
  scaleMax?: number;
  weight?: number;
  reverseScored?: boolean;
  active?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

interface QuestionsClientProps {
  questions: QuestionRecord[];
}

export function QuestionsClient({
  questions: initialQuestions,
}: QuestionsClientProps) {
  const router = useRouter();
  const questions = initialQuestions;
  const [formOpen, setFormOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<
    QuestionRecord | undefined
  >();
  const [deleteConfirm, setDeleteConfirm] = useState<QuestionRecord | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditingQuestion(undefined);
    setFormOpen(true);
  };
  const openEdit = (q: QuestionRecord) => {
    setEditingQuestion(q);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setEditingQuestion(undefined);
  };
  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      setError(null);
      await deleteQuestionAction(deleteConfirm.id);
      setDeleteConfirm(null);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Suppression impossible.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
            Questions
          </h1>
          <p className="mt-1 text-sm text-muted">
            Gérer le questionnaire étudiant ({questions.length} question
            {questions.length === 1 ? "" : "s"}).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="ui-button ui-button-primary min-h-10 shrink-0 px-4 text-xs"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Nouvelle question</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="ui-error-state p-3.5 text-sm">
          {error}
        </div>
      )}

      {questions.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">
            Aucune question. Créez la première.
          </p>
        </div>
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Catégorie</th>
                  <th>Critères</th>
                  <th className="text-center">Échelle</th>
                  <th className="text-center">Poids</th>
                  <th className="text-center">Inversé</th>
                  <th className="text-center">Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <p className="font-medium text-foreground">
                        {q.questionText}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        {q.id}
                      </p>
                    </td>
                    <td className="text-muted">{q.category}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {(q.traitIds ?? []).map((t) => (
                          <span key={t} className="ui-chip">
                            {t}
                          </span>
                        ))}
                        {(q.traitIds ?? []).length === 0 && (
                          <span className="text-xs text-muted">aucun</span>
                        )}
                      </div>
                    </td>
                    <td className="text-center font-mono text-xs tabular-nums">
                      {q.scaleMin}–{q.scaleMax}
                    </td>
                    <td className="text-center">
                      <span className="ui-badge font-mono tabular-nums">
                        {q.weight}
                      </span>
                    </td>
                    <td className="text-center">
                      {q.reverseScored ? (
                        <span className="text-xs font-semibold text-[var(--status-warning-fg)]">
                          Oui
                        </span>
                      ) : (
                        <span className="text-xs text-muted">Non</span>
                      )}
                    </td>
                    <td className="text-center">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          q.active === false
                            ? "ui-status-danger"
                            : "ui-status-success"
                        }`}
                      >
                        {q.active === false ? "Inactif" : "Actif"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(q)}
                          className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                        >
                          Éditer
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(q)}
                          className="ui-button ui-button-ghost min-h-8 px-3 py-1 text-xs text-[var(--status-danger-fg)]"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated max-h-[90vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">
                {editingQuestion
                  ? `Modifier : ${(editingQuestion.questionText ?? "").slice(0, 48)}…`
                  : "Nouvelle question"}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <QuestionForm
              question={editingQuestion}
              onSave={() => {
                closeForm();
                router.refresh();
              }}
              onCancel={closeForm}
            />
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Supprimer cette question ?
            </h2>
            <p className="mt-2 text-sm text-muted">
              « {(deleteConfirm.questionText ?? "").slice(0, 60)}… » sera
              définitivement supprimée.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="ui-button ui-button-primary min-h-10 text-xs"
              >
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="ui-button ui-button-secondary min-h-10 text-xs"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
