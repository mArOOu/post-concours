import Link from "next/link";
import { requireAdminPageSession } from "@/lib/auth/session";
import { listInterviews } from "@/src/services/firestore/interviews";
import { listQuestions } from "@/src/services/firestore/questions";
import { listResponses } from "@/src/services/firestore/responses";
import { listSpecialties } from "@/src/services/firestore/specialties";

const quickActions = [
  { label: "Gérer les spécialités", href: "/admin/specialties" },
  { label: "Compléter les profils", href: "/admin/specialty-profiles" },
  { label: "Examiner les avis terrain", href: "/admin/resident-interviews" },
  { label: "Consulter les statistiques", href: "/admin/analytics" },
];

export default async function AdminPage() {
  await requireAdminPageSession();

  const [specialties, questions, responses, interviews] = await Promise.all([
    listSpecialties(),
    listQuestions(),
    listResponses(),
    listInterviews(),
  ]);

  const activeSpecialties = specialties.filter(
    (specialty) => specialty.active !== false,
  );
  const activeQuestions = questions.filter(
    (question) => question.active !== false,
  );
  const pendingInterviews = interviews.filter(
    (interview) => interview.approvalStatus === "pending-review",
  );
  const approvedInterviews = interviews.filter(
    (interview) => interview.approvalStatus === "approved",
  );
  const baselineSpecialties = activeSpecialties.filter(
    (specialty) => specialty.source !== "resident-survey",
  );
  const incompleteQuestions = activeQuestions.filter(
    (question) =>
      !question.traitIds?.length || !question.questionText.trim(),
  );

  const summaryCards = [
    { label: "Total spécialités actives", value: activeSpecialties.length },
    { label: "Questions actives", value: activeQuestions.length },
    { label: "Réponses étudiants", value: responses.length },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl space-y-8 px-5 py-8 sm:px-8 sm:py-12">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted">
          Administration
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Tableau de bord
        </h1>
      </header>

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Résumé des données"
      >
        {summaryCards.map((card) => (
          <article key={card.label} className="ui-card p-5 sm:p-6">
            <h2 className="text-sm font-medium text-muted">{card.label}</h2>
            <p className="mt-3 text-3xl font-semibold">{card.value}</p>
          </article>
        ))}
        <article className="ui-card p-5 sm:p-6">
          <h2 className="text-sm font-medium text-muted">
            Avis terrain approuvés / en attente
          </h2>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-3xl font-semibold">
              {approvedInterviews.length}
            </span>
            <span className="text-sm text-muted">approuvés</span>
            <span className="text-3xl font-semibold">
              {pendingInterviews.length}
            </span>
            <span className="text-sm text-muted">en attente</span>
          </p>
        </article>
      </section>

      <section className="ui-surface-elevated p-5 sm:p-8">
        <h2 className="text-2xl font-semibold">État des données</h2>
        <ul className="mt-5 space-y-3">
          <li className="ui-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                {pendingInterviews.length > 0
                  ? `${pendingInterviews.length} avis terrain à examiner`
                  : "Aucun avis terrain en attente"}
              </p>
              <p className="mt-1 text-sm text-muted">
                Les avis doivent être examinés avant leur publication.
              </p>
            </div>
            <Link
              href="/admin/resident-interviews"
              className="ui-button ui-button-secondary min-h-12 justify-center"
            >
              Examiner les avis
            </Link>
          </li>
          <li className="ui-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                {baselineSpecialties.length} spécialité
                {baselineSpecialties.length === 1 ? "" : "s"} avec une estimation
                initiale
              </p>
              <p className="mt-1 text-sm text-muted">
                Ces profils ne sont pas encore établis à partir d&apos;avis terrain.
              </p>
            </div>
            <Link
              href="/admin/specialty-profiles"
              className="ui-button ui-button-secondary min-h-12 justify-center"
            >
              Voir les profils
            </Link>
          </li>
          <li className="ui-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                {incompleteQuestions.length > 0
                  ? `${incompleteQuestions.length} question${incompleteQuestions.length === 1 ? "" : "s"} à compléter`
                  : "Toutes les questions actives sont complètes"}
              </p>
              <p className="mt-1 text-sm text-muted">
                Chaque question doit avoir un texte et être liée à au moins un critère.
              </p>
            </div>
            <Link
              href="/admin/questions"
              className="ui-button ui-button-secondary min-h-12 justify-center"
            >
              Vérifier les questions
            </Link>
          </li>
        </ul>
      </section>

      <nav aria-label="Actions rapides">
        <h2 className="text-2xl font-semibold">Accès rapides</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="ui-card flex min-h-14 items-center justify-between gap-3 p-4 font-semibold hover:border-accent"
            >
              {action.label}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      </nav>
    </main>
  );
}
