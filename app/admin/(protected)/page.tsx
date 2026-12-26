import Link from "next/link";
import { requireAdminPageSession } from "@/lib/auth/session";
import {
  ArrowRightIcon,
  BarChartIcon,
  GridIcon,
  MessageSquareIcon,
  SlidersIcon,
} from "@/src/components/ui/Icons";
import { listInterviews } from "@/src/services/firestore/interviews";
import { listQuestions } from "@/src/services/firestore/questions";
import { listResponses } from "@/src/services/firestore/responses";
import { listSpecialties } from "@/src/services/firestore/specialties";

const quickActions = [
  { label: "Avis terrain", href: "/admin/resident-interviews", Icon: MessageSquareIcon },
  { label: "Spécialités", href: "/admin/specialties", Icon: GridIcon },
  { label: "Profils 12D", href: "/admin/specialty-profiles", Icon: SlidersIcon },
  { label: "Analytique", href: "/admin/analytics", Icon: BarChartIcon },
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
  const coveredCount = activeSpecialties.length - baselineSpecialties.length;
  const incompleteQuestions = activeQuestions.filter(
    (question) => !question.traitIds?.length || !question.questionText.trim(),
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground sm:text-4xl">
          Tableau de bord
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          Synthèse en direct des spécialités, avis terrain et réponses étudiants.
        </p>
      </header>

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Indicateurs clés"
      >
        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">Spécialités actives</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {activeSpecialties.length}
          </p>
        </article>

        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">Couverture terrain</p>
          <p className="mt-2 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-3xl font-semibold text-foreground">
              {coveredCount}
            </span>
            <span className="text-sm text-muted">
              / {activeSpecialties.length}
            </span>
          </p>
        </article>

        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">
            Avis approuvés / en attente
          </p>
          <p className="mt-2 flex items-baseline gap-2.5 font-mono tabular-nums">
            <span className="text-3xl font-semibold text-foreground">
              {approvedInterviews.length}
            </span>
            <span
              className={`text-sm font-medium ${
                pendingInterviews.length > 0
                  ? "text-[var(--status-warning-fg)]"
                  : "text-muted"
              }`}
            >
              +{pendingInterviews.length} en attente
            </span>
          </p>
        </article>

        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">Réponses étudiants</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {responses.length}
          </p>
        </article>
      </section>

      <section className="ui-card overflow-hidden">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-base font-semibold text-foreground">
            État des données
          </h2>
        </div>
        <ul className="divide-y divide-border">
          <li className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                  pendingInterviews.length > 0
                    ? "bg-[var(--warning)]"
                    : "bg-[var(--success)]"
                }`}
              />
              <div>
                <p className="font-medium text-foreground">
                  {pendingInterviews.length > 0
                    ? `${pendingInterviews.length} avis terrain à examiner`
                    : "Aucun avis terrain en attente"}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Les avis sont relus et validés avant publication.
                </p>
              </div>
            </div>
            <Link
              href="/admin/resident-interviews"
              className="ui-button ui-button-secondary min-h-10 shrink-0 justify-center text-xs"
            >
              Examiner les avis
            </Link>
          </li>

          <li className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                  baselineSpecialties.length > 0
                    ? "bg-accent"
                    : "bg-[var(--success)]"
                }`}
              />
              <div>
                <p className="font-medium text-foreground">
                  {baselineSpecialties.length} spécialité
                  {baselineSpecialties.length === 1 ? "" : "s"} avec une
                  estimation initiale
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  En attente d&apos;au moins un avis terrain approuvé.
                </p>
              </div>
            </div>
            <Link
              href="/admin/specialty-profiles"
              className="ui-button ui-button-secondary min-h-10 shrink-0 justify-center text-xs"
            >
              Voir les profils
            </Link>
          </li>

          <li className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
                  incompleteQuestions.length > 0
                    ? "bg-[var(--danger)]"
                    : "bg-[var(--success)]"
                }`}
              />
              <div>
                <p className="font-medium text-foreground">
                  {incompleteQuestions.length > 0
                    ? `${incompleteQuestions.length} question${incompleteQuestions.length === 1 ? "" : "s"} à compléter`
                    : "Toutes les questions actives sont complètes"}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Chaque question doit avoir un texte et un critère associé.
                </p>
              </div>
            </div>
            <Link
              href="/admin/questions"
              className="ui-button ui-button-secondary min-h-10 shrink-0 justify-center text-xs"
            >
              Vérifier les questions
            </Link>
          </li>
        </ul>
      </section>

      <nav aria-label="Accès rapides">
        <h2 className="mb-3 text-base font-semibold text-foreground">
          Accès rapides
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map(({ label, href, Icon }) => (
            <Link
              key={href}
              href={href}
              className="ui-card has-hover group flex min-h-14 items-center justify-between gap-3 px-5 py-4 font-medium text-foreground"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-accent" />
                <span>{label}</span>
              </span>
              <ArrowRightIcon className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
