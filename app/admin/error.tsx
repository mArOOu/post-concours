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
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center px-5 py-10 sm:px-8">
      <section className="ui-error-state w-full p-7 sm:p-10">
        <h1 className="font-display text-3xl font-normal">
          Une erreur est survenue
        </h1>
        <p className="mt-3 text-sm leading-6 opacity-90">
          La page d&apos;administration n&apos;a pas pu s&apos;afficher.
          Réessayez ou reconnectez-vous.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="ui-button ui-button-primary min-h-11 justify-center"
          >
            Réessayer
          </button>
          <Link
            href="/admin/login"
            className="ui-button ui-button-secondary min-h-11 justify-center"
          >
            Retour à la connexion
          </Link>
        </div>
      </section>
    </main>
  );
}
