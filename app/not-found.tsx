import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";

export default function NotFound() {
  return (
    <PublicShell>
      <main className="mx-auto flex min-h-[65vh] w-full max-w-4xl items-center px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <section className="ui-surface-elevated w-full p-6 sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Erreur 404
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Page introuvable
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
            Cette adresse ne mène à aucune page. Revenez à l&apos;accueil pour
            poursuivre votre exploration.
          </p>
          <div className="mt-7">
            <Link
              href="/"
              className="ui-button ui-button-primary min-h-12 justify-center"
            >
              Retour à l&apos;accueil
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
