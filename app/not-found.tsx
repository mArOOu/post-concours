import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { ArrowLeftIcon } from "@/src/components/ui/Icons";

export default function NotFound() {
  return (
    <PublicShell>
      <main className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center px-5 py-12 sm:px-8">
        <section className="w-full py-6">
          <p className="font-mono text-sm font-medium text-muted">404</p>
          <h1 className="font-display mt-3 text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
            Page introuvable
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-muted">
            Cette adresse ne mène à aucune page. Revenez à l&apos;accueil pour
            poursuivre votre exploration.
          </p>
          <div className="mt-8">
            <Link
              href="/"
              className="ui-button ui-button-primary min-h-11 justify-center px-6"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              <span>Retour à l&apos;accueil</span>
            </Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
