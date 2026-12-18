"use client";

import { useEffect, useRef, useState } from "react";

export default function CopyResultsLinkButton() {
  const [feedback, setFeedback] = useState("");
  const timeoutId = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeoutId.current !== null) {
        window.clearTimeout(timeoutId.current);
      }
    },
    [],
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback("Lien copié !");
    } catch {
      setFeedback("Impossible de copier le lien.");
    }

    if (timeoutId.current !== null) {
      window.clearTimeout(timeoutId.current);
    }
    timeoutId.current = window.setTimeout(() => setFeedback(""), 2000);
  };

  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <button
        type="button"
        onClick={handleCopy}
        className="ui-button ui-button-secondary min-h-12 w-full justify-center sm:w-auto"
      >
        Copier le lien
      </button>
      <span className="text-sm text-muted" aria-live="polite">
        {feedback}
      </span>
    </div>
  );
}
