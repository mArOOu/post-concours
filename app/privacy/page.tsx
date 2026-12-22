import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";

export const metadata = {
  title: "Confidentialité | MedMatch Algeria",
  description:
    "Comment MedMatch Algeria protège vos réponses et vos résultats.",
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-8 sm:py-12 lg:px-10 lg:py-16">
        <section className="ui-surface-elevated p-6 sm:p-10 lg:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
            Vos données
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Politique de confidentialité
          </h1>
          <p className="mt-4 text-sm text-muted">
            Dernière mise à jour : 1er novembre 2026
          </p>

          <div className="mt-8 space-y-8 text-base leading-8">
            <section>
              <h2 className="text-xl font-semibold">Les informations recueillies</h2>
              <p className="mt-3 text-muted">
                Si vous envoyez le test, vos réponses, l&apos;état de
                complétion et la date d&apos;envoi sont enregistrés pour
                calculer vos résultats. Le test public ne demande ni nom, ni
                adresse courriel, ni création de compte, ni localisation
                précise. Vos réponses sont donc recueillies sans chercher à
                vous identifier.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">L&apos;utilisation de vos réponses</h2>
              <p className="mt-3 text-muted">
                Elles servent à établir et afficher les spécialités qui
                correspondent le mieux à vos préférences. Des données
                regroupées ou rendues anonymes peuvent aider à améliorer les
                questions et les informations présentées. Ces résultats sont
                des repères et ne remplacent pas les conseils d&apos;un
                professionnel, d&apos;un enseignant ou de votre faculté.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">Le lien vers vos résultats</h2>
              <p className="mt-3 text-muted">
                Chaque résultat est associé à un identifiant aléatoire dans
                son adresse web. Toute personne qui possède ce lien peut
                consulter les résultats associés. Partagez-le uniquement si
                vous acceptez que son destinataire puisse les voir.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">Durée de conservation</h2>
              <p className="mt-3 text-muted">
                Les réponses sont conservées pendant 90 jours au maximum afin
                que vous puissiez retrouver vos résultats. Elles sont ensuite
                supprimées. Vous pouvez les supprimer vous-même à tout moment
                depuis la page de vos résultats (bouton « Supprimer mes
                réponses »).
              </p>
            </section>

            <section>
              <h2 className="text-xl font-semibold">Votre choix</h2>
              <p className="mt-3 text-muted">
                Vous pouvez parcourir les spécialités sans envoyer le test.
                L&apos;envoi de vos réponses est facultatif ; votre accord à
                cette notice est demandé avant leur enregistrement.
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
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
