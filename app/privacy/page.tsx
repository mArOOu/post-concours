import Link from "next/link";
import PublicShell from "@/src/components/layout/PublicShell";
import { ArrowRightIcon } from "@/src/components/ui/Icons";

export const metadata = {
  title: "Confidentialité | MedMatch Algeria",
  description:
    "Comment MedMatch Algeria protège vos réponses et vos résultats.",
};

const sections = [
  {
    title: "Les informations recueillies",
    body: "Si vous envoyez le test, vos réponses, l'état de complétion et la date d'envoi sont enregistrés pour calculer vos résultats. Le test public ne demande ni nom, ni adresse courriel, ni création de compte, ni localisation précise. Vos réponses sont donc recueillies sans chercher à vous identifier.",
  },
  {
    title: "L'utilisation de vos réponses",
    body: "Elles servent à établir et afficher les spécialités qui correspondent le mieux à vos préférences. Des données regroupées ou rendues anonymes peuvent aider à améliorer les questions et les informations présentées. Ces résultats sont des repères et ne remplacent pas les conseils d'un professionnel, d'un enseignant ou de votre faculté.",
  },
  {
    title: "Le lien vers vos résultats",
    body: "Chaque résultat est associé à un identifiant aléatoire dans son adresse web. Toute personne qui possède ce lien peut consulter les résultats associés. Partagez-le uniquement si vous acceptez que son destinataire puisse les voir.",
  },
  {
    title: "Durée de conservation",
    body: "Vos réponses anonymes sont conservées afin que vous puissiez retrouver vos résultats et nous aider à améliorer la plateforme. Vous pouvez les supprimer vous-même à tout moment depuis la page de vos résultats (bouton « Supprimer mes réponses »).",
  },
  {
    title: "Votre choix",
    body: "Vous pouvez parcourir les spécialités sans envoyer le test. L'envoi de vos réponses est facultatif ; votre accord à cette notice est demandé avant leur enregistrement.",
  },
];

export default function PrivacyPage() {
  return (
    <PublicShell>
      <main className="mx-auto w-full max-w-3xl px-5 pt-10 pb-8 sm:px-8 sm:pt-14">
        <header className="animate-enter">
          <h1 className="font-display text-4xl font-normal tracking-[-0.03em] text-foreground sm:text-5xl">
            Politique de confidentialité
          </h1>
          <p className="mt-3 text-sm text-muted">
            Dernière mise à jour : 23 décembre 2026
          </p>
        </header>

        <div className="mt-10 divide-y divide-border border-t border-border">
          {sections.map((section) => (
            <section key={section.title} className="py-7">
              <h2 className="text-lg font-semibold tracking-[-0.015em] text-foreground">
                {section.title}
              </h2>
              <p className="mt-3 text-base leading-7 text-muted">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-8 sm:flex-row">
          <Link
            href="/questionnaire"
            className="ui-button ui-button-primary min-h-12 justify-center px-6"
          >
            <span>Faire le test</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className="ui-button ui-button-secondary min-h-12 justify-center px-6"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
