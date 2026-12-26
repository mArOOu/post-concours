"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/src/components/ui/Icons";

export default function CopyResultsLinkButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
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
      setStatus("copied");
    } catch {
      setStatus("error");
    }

    if (timeoutId.current !== null) {
      window.clearTimeout(timeoutId.current);
    }
    timeoutId.current = window.setTimeout(() => setStatus("idle"), 2200);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-live="polite"
      className="ui-button ui-button-secondary min-h-11 w-full justify-center sm:w-auto"
    >
      {status === "copied" ? (
        <>
          <CheckIcon className="h-4 w-4 text-[var(--success)]" />
          <span>Lien copié</span>
        </>
      ) : status === "error" ? (
        <span>Échec de copie</span>
      ) : (
        <>
          <CopyIcon className="h-4 w-4" />
          <span>Copier le lien</span>
        </>
      )}
    </button>
  );
}
