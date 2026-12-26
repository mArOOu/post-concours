import { listResponses } from "@/src/services/firestore/responses";
import { listSpecialties } from "@/src/services/firestore/specialties";
import { listQuestions } from "@/src/services/firestore/questions";
import { getActiveScoringModel } from "@/src/services/firestore/settings";
import { computeScoresWithQuestions } from "@/src/services/firestore/scoring";
import { requireAdminPageSession } from "@/lib/auth/session";

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timestampToIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object" && "toDate" in value) {
    const date = (value as { toDate: () => Date }).toDate();
    return date instanceof Date ? date.toISOString() : "";
  }
  return typeof value === "string" ? value : "";
}

export default async function AdminAnalyticsPage() {
  await requireAdminPageSession();

  const [responses, specialties, questions, scoringModel] = await Promise.all([
    listResponses(),
    listSpecialties(),
    listQuestions(),
    getActiveScoringModel(),
  ]);

  const activeSpecialties = specialties.filter((s) => s.active !== false);

  const recentResponses = responses
    .map((r) => ({
      id: r.id,
      answers: r.answers,
      createdAt: timestampToIso(r.createdAt),
    }))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    .slice(0, 20);

  const now = new Date();
  const dayMs = 86400000;
  const counts: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * dayMs);
    counts[d.toISOString().slice(0, 10)] = 0;
  }
  for (const r of responses) {
    const ts = timestampToIso(r.createdAt);
    const key = ts.slice(0, 10);
    if (counts[key] !== undefined) counts[key]++;
  }
  const dailyCounts = Object.entries(counts).map(([date, count]) => ({
    date,
    count,
  }));

  const matchCounts: Record<string, number> = {};
  if (scoringModel && activeSpecialties.length > 0) {
    for (const r of responses) {
      const results = computeScoresWithQuestions(
        r.answers,
        scoringModel,
        activeSpecialties.map((s) => ({
          id: s.id,
          name: s.name,
          slug: s.slug,
          attributeScores: s.attributeScores,
        })),
        questions,
      );
      if (results.length > 0) {
        matchCounts[results[0].specialtyName] =
          (matchCounts[results[0].specialtyName] ?? 0) + 1;
      }
    }
  }
  const topMatches = Object.entries(matchCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const totalCount = responses.length;
  const recentCount = recentResponses.length;
  const weekCount = dailyCounts.reduce((a, d) => a + d.count, 0);
  const maxDaily = Math.max(...dailyCounts.map((x) => x.count), 1);
  const maxMatch = Math.max(...topMatches.map((x) => x.count), 1);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
          Analytique
        </h1>
        <p className="mt-1 text-sm text-muted">
          Vue d&apos;ensemble des réponses étudiants et spécialités les plus
          recommandées.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">Total réponses</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {totalCount}
          </p>
        </article>
        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">7 derniers jours</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {weekCount}
          </p>
        </article>
        <article className="ui-card p-5">
          <p className="text-xs font-medium text-muted">Soumissions récentes</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {recentCount}
          </p>
        </article>
      </div>

      <section className="ui-card p-6">
        <h2 className="mb-5 text-sm font-semibold text-foreground">
          Tendance quotidienne (7 jours)
        </h2>
        <div className="flex h-36 items-end gap-3">
          {dailyCounts.map((d) => {
            const pct = d.count === 0 ? 4 : Math.max((d.count / maxDaily) * 100, 10);
            return (
              <div
                key={d.date}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="font-mono text-xs tabular-nums text-muted">
                  {d.count}
                </span>
                <div
                  className={`w-full max-w-12 rounded-t-lg transition-all ${
                    d.count > 0 ? "bg-accent" : "bg-surface-subtle"
                  }`}
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[11px] capitalize text-muted">
                  {new Date(d.date).toLocaleDateString("fr-FR", {
                    weekday: "short",
                  })}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="ui-card p-6">
        <h2 className="mb-4 text-sm font-semibold text-foreground">
          Spécialités les plus recommandées
        </h2>
        {topMatches.length === 0 ? (
          <p className="text-sm text-muted">
            Pas assez de données pour afficher le classement.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {topMatches.map((m, i) => (
              <div key={m.name} className="flex items-center gap-4 py-3">
                <span className="w-6 shrink-0 font-mono text-xs font-semibold tabular-nums text-muted">
                  #{i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-foreground">
                      {m.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                      {m.count}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(m.count / maxMatch) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="ui-card overflow-hidden">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-sm font-semibold text-foreground">
            Réponses récentes
          </h2>
        </div>
        {recentResponses.length === 0 ? (
          <p className="px-6 py-8 text-sm text-muted">
            Aucune réponse enregistrée.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date</th>
                  <th>Questions répondues</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentResponses.map((r) => {
                  const answeredCount = Object.keys(r.answers).length;
                  return (
                    <tr key={r.id}>
                      <td className="font-mono text-xs text-muted">
                        {r.id.slice(0, 8)}…
                      </td>
                      <td className="whitespace-nowrap text-muted">
                        {formatDate(r.createdAt)}
                      </td>
                      <td>
                        <span className="ui-chip font-mono tabular-nums">
                          {answeredCount} q
                        </span>
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            answeredCount > 0
                              ? "ui-status-success"
                              : "ui-status-neutral"
                          }`}
                        >
                          {answeredCount > 0 ? "Calculé" : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
