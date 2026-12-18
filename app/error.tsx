"use client";

import Link from "next/link";
import { useEffect } from "react";
import PublicShell from "@/src/components/layout/PublicShell";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PublicShell>
      <main className="mx-auto flex min-h-[65vh] w-full max-w-4xl items-center px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <section className="ui-error-state w-full p-6 sm:p-10 lg:p-12">
          <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Une erreur est survenue
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            La page n&apos;a pas pu s&apos;afficher. Vous pouvez réessayer ou
            revenir à l&apos;accueil.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="ui-button ui-button-primary min-h-12 justify-center"
              onClick={reset}
            >
              Réessayer
            </button>
            <Link
              href="/"
              className="ui-button ui-button-secondary min-h-12 justify-center"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
