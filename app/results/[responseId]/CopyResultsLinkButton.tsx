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
      setFeedback("Link copied!");
    } catch {
      setFeedback("Could not copy link.");
    }

    if (timeoutId.current !== null) {
      window.clearTimeout(timeoutId.current);
    }
    timeoutId.current = window.setTimeout(() => setFeedback(""), 2000);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="ui-button ui-button-secondary"
      >
        Copy link
      </button>
      <span className="text-sm text-muted" aria-live="polite">
        {feedback}
      </span>
    </div>
  );
}
