"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminError({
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
    <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-5 py-8 sm:px-8">
      <section className="ui-error-state w-full p-6 sm:p-10">
        <h1 className="text-3xl font-semibold">Une erreur est survenue</h1>
        <p className="mt-4 leading-7 text-muted">
          La page d&apos;administration n&apos;a pas pu s&apos;afficher.
          Réessayez ou reconnectez-vous.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="ui-button ui-button-primary min-h-12 justify-center"
          >
            Réessayer
          </button>
          <Link
            href="/admin/login"
            className="ui-button ui-button-secondary min-h-12 justify-center"
          >
            Retour à la connexion
          </Link>
        </div>
      </section>
    </main>
  );
}
