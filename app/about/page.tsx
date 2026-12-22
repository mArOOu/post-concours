import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { RESIDENT_SURVEY_FORM_URL } from "@/src/constants/medmatchData";
import {
  listContributors,
  type ContributorType,
} from "@/src/services/firestore/contributors";

export const revalidate = 3600;

const CONTRIBUTION_LABELS: Record<ContributorType, string> = {
  "story-share": "Partage en story",
  "community-relay": "Relais communauté",
  testimonial: "Témoignage",
};

function getSafeProfileUrl(raw?: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

export default async function AboutPage() {
  const contributors = (await listContributors().catch(() => []))
    .filter((item) => item.active !== false)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-5xl space-y-8 px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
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

        <section
          id="remerciements"
          className="ui-surface-elevated scroll-mt-24 p-6 sm:p-10 lg:p-12"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Remerciements
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Merci à la communauté
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Celles et ceux qui ont aidé à partager l&apos;enquête en story et
            auprès de leurs collègues permettent à MedMatch Algeria de refléter
            la vraie réalité du terrain.
          </p>

          {contributors.length === 0 ? (
            <div className="ui-card mt-6 p-5 text-sm leading-7 text-muted">
              Merci à tous les résidents, assistants et spécialistes qui
              partagent déjà l&apos;enquête en story et dans les groupes
              médicaux. Cette page mettra très bientôt leurs noms et comptes en
              avant !
            </div>
          ) : (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {contributors.map((item) => {
                const safeUrl = getSafeProfileUrl(item.profileUrl);
                const content = (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">{item.name}</h3>
                      <span className="ui-chip">
                        {CONTRIBUTION_LABELS[item.contributionType] ??
                          "Contributeur"}
                      </span>
                    </div>
                    {(item.role || item.handle) && (
                      <p className="mt-2 text-sm text-muted">
                        {[item.role, item.handle].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </>
                );

                return safeUrl ? (
                  <a
                    key={item.id}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ui-card has-hover p-4"
                  >
                    {content}
                  </a>
                ) : (
                  <article key={item.id} className="ui-card p-4">
                    {content}
                  </article>
                );
              })}
            </div>
          )}

          <div className="ui-card mt-6 flex flex-col gap-4 border-accent/25 bg-accent/5 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold">
                Vous voulez aider à enrichir les données ?
              </h3>
              <p className="mt-1 text-sm text-muted">
                Répondez ou partagez le formulaire en 5 minutes auprès de vos
                collègues.
              </p>
            </div>
            <a
              href={RESIDENT_SURVEY_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="ui-button ui-button-primary min-h-12 shrink-0 justify-center"
            >
              Participer à l&apos;enquête
            </a>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
