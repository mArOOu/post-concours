import Link from "next/link";
import { requireAdminPageSession } from "@/lib/auth/session";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { listQuestions } from "@/src/services/firestore/questions";
import { listAttributeDefinitions } from "@/src/services/firestore/settings";

const canonicalOrder = new Map<string, number>(
  CANONICAL_ATTRIBUTES.map((attr, index) => [attr.id, index]),
);

export default async function AdminTraitsPage() {
  await requireAdminPageSession();

  const [defs, questions] = await Promise.all([
    listAttributeDefinitions(),
    listQuestions(),
  ]);

  const rawAttributes =
    defs.length > 0
      ? defs.map((def) => ({
          id: def.id,
          name: def.name,
          description: def.description,
          category: def.category,
          active: def.active !== false,
        }))
      : CANONICAL_ATTRIBUTES.map((attr) => ({
          id: attr.id,
          name: attr.name,
          description: attr.description,
          category: attr.category,
          active: attr.active,
        }));

  const attributes = [...rawAttributes].sort((a, b) => {
    const orderA = canonicalOrder.get(a.id);
    const orderB = canonicalOrder.get(b.id);
    if (orderA !== undefined && orderB !== undefined) return orderA - orderB;
    if (orderA !== undefined) return -1;
    if (orderB !== undefined) return 1;
    return a.name.localeCompare(b.name);
  });

  const counts: Record<string, number> = {};
  for (const q of questions) {
    for (const t of q.traitIds ?? []) {
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
            Critères / Dimensions
          </h1>
          <p className="mt-1 text-sm text-muted">
            Les {attributes.length} dimensions utilisées pour comparer les
            étudiants aux spécialités.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="ui-button ui-button-secondary min-h-10 shrink-0 text-xs"
        >
          Modifier dans Réglages
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {attributes.map((attr) => {
          const count = counts[attr.id] ?? 0;
          return (
            <article key={attr.id} className="ui-card flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-muted">{attr.category}</p>
                  <h2 className="mt-0.5 font-semibold text-foreground">
                    {attr.name}
                  </h2>
                </div>
                <span className="ui-chip shrink-0 font-mono tabular-nums">
                  {count} q
                </span>
              </div>
              <p className="flex-1 text-sm leading-6 text-muted">
                {attr.description || "Aucune description configurée."}
              </p>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                <span className="font-mono text-muted">{attr.id}</span>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 font-semibold ${
                    attr.active ? "ui-status-success" : "ui-status-danger"
                  }`}
                >
                  {attr.active ? "Actif" : "Inactif"}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
