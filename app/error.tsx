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
      <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center px-5 py-12 sm:px-8">
        <section className="ui-error-state w-full p-7 sm:p-10">
          <h1 className="font-display text-3xl font-normal sm:text-4xl">
            Une erreur est survenue
          </h1>
          <p className="mt-4 text-base leading-7 opacity-90">
            La page n&apos;a pas pu s&apos;afficher. Vous pouvez réessayer ou
            revenir à l&apos;accueil.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              className="ui-button ui-button-primary min-h-11 justify-center"
              onClick={reset}
            >
              Réessayer
            </button>
            <Link
              href="/"
              className="ui-button ui-button-secondary min-h-11 justify-center"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
