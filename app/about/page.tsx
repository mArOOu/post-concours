import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";

export default function AboutPage() {
  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Notre démarche
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Aider chaque étudiant à choisir en connaissance de cause.
          </h1>
          <div className="mt-6 max-w-3xl space-y-5 text-base leading-8 text-muted">
            <p>
              MedMatch Algeria accompagne les étudiants en médecine après le
              concours de résidanat. Notre objectif est de rendre les
              spécialités plus faciles à comprendre et à comparer, en tenant
              compte de la réalité de la formation et de l&apos;exercice en
              Algérie.
            </p>
            <p>
              Le test vous aide à préciser vos priorités : rythme de travail,
              gardes, pratique, relation avec les patients et projets
              professionnels. Vous pouvez ensuite consulter les fiches et les
              témoignages publiés avec l&apos;accord de leurs auteurs.
            </p>
            <p>
              Les résultats sont des repères pour votre réflexion, pas une
              décision à votre place. Le choix final vous appartient et peut
              aussi s&apos;appuyer sur les échanges avec vos enseignants, vos
              proches et les professionnels de santé.
            </p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary min-h-12 justify-center"
            >
              Faire le test
            </Link>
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
