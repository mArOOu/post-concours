import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { ArrowRightIcon, ExternalLinkIcon } from "@/src/components/ui/Icons";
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
      <main className="mx-auto w-full max-w-4xl px-5 pt-10 pb-8 sm:px-8 sm:pt-14">
        <article className="animate-enter">
          <h1 className="font-display text-balance text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
            Aider chaque étudiant à choisir en connaissance de cause.
          </h1>
          <div className="mt-8 max-w-2xl space-y-5 text-base leading-8 text-muted">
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
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/questionnaire"
              className="ui-button ui-button-primary min-h-12 justify-center px-6"
            >
              <span>Faire le test</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link
              href="/specialties"
              className="ui-button ui-button-secondary min-h-12 justify-center px-6"
            >
              Explorer les spécialités
            </Link>
          </div>
        </article>

        <section
          id="remerciements"
          className="mt-16 scroll-mt-24 border-t border-border pt-12"
        >
          <h2 className="font-display text-3xl font-normal text-foreground sm:text-4xl">
            Merci à la communauté
          </h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
            Celles et ceux qui ont aidé à partager l&apos;enquête en story et
            auprès de leurs collègues permettent à MedMatch Algeria de refléter
            la vraie réalité du terrain.
          </p>

          {contributors.length === 0 ? (
            <div className="ui-empty-state mt-6 text-sm leading-7 text-muted">
              Merci à tous les résidents, assistants et spécialistes qui
              partagent déjà l&apos;enquête en story et dans les groupes
              médicaux. Cette section mettra très bientôt leurs noms et comptes
              en avant.
            </div>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {contributors.map((item) => {
                const safeUrl = getSafeProfileUrl(item.profileUrl);
                const content = (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="font-semibold text-foreground">
                        {item.name}
                      </h3>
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

          <div className="ui-card mt-10 flex flex-col gap-4 bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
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
              className="ui-button ui-button-accent min-h-11 shrink-0 justify-center px-5"
            >
              <span>Participer à l&apos;enquête</span>
              <ExternalLinkIcon className="h-4 w-4" />
            </a>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
