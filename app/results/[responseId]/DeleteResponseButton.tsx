"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrashIcon } from "@/src/components/ui/Icons";

const DRAFT_KEY = "medmatch_questionnaire_draft_v1";

export default function DeleteResponseButton({
  responseId,
}: {
  responseId: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Voulez-vous vraiment supprimer définitivement vos réponses et ce lien de résultats ?",
    );
    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/responses/${encodeURIComponent(responseId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          data?.error ?? "Impossible de supprimer vos réponses pour le moment.",
        );
      }

      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore storage errors in restricted browsing modes.
      }

      router.replace("/");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de supprimer vos réponses pour le moment.",
      );
      setDeleting(false);
    }
  };

  return (
    <div className="mt-10 border-t border-border pt-6">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          Vous pouvez supprimer vos réponses immédiatement si vous ne souhaitez
          plus conserver ce lien de résultats.
        </p>
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={deleting}
          className="ui-button ui-button-ghost min-h-10 shrink-0 px-4 text-xs text-[var(--status-danger-fg)] hover:bg-[var(--status-danger-bg)]"
        >
          <TrashIcon className="h-3.5 w-3.5" />
          <span>{deleting ? "Suppression…" : "Supprimer mes réponses"}</span>
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs text-[var(--status-danger-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}
