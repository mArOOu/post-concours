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
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Traits / Attributs</h1>
        <p className="mt-1 text-sm text-muted">
          Les {attributes.length} dimensions utilisées par le moteur de scoring pour comparer les candidats aux spécialités.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {attributes.map((attr) => {
          const count = counts[attr.id] ?? 0;
          return (
            <div key={attr.id} className="ui-card-elevated flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-lg font-bold text-accent">
                    {attr.name[0] ?? attr.id[0]}
                  </div>
                  <div>
                    <h2 className="font-semibold">{attr.name}</h2>
                    <p className="text-[11px] text-muted">{attr.category}</p>
                  </div>
                </div>
                <span className="ui-badge text-xs">
                  {count} question{count !== 1 ? "s" : ""}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                {attr.description || "Aucune description configurée."}
              </p>
              <div className="flex items-center gap-2 text-xs text-muted">
                <span className="font-mono">{attr.id}</span>
                <span className="text-foreground/20">·</span>
                <span
                  className={`inline-flex h-5 items-center rounded-full px-2 ${
                    attr.active
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-red-50 text-red-500"
                  }`}>
                  {attr.active ? "Actif" : "Inactif"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-xl border border-border/40 bg-muted/20 p-5">
        <h3 className="mb-3 text-sm font-medium">Note</h3>
        <p className="text-sm text-muted">
          Pour modifier les noms, descriptions ou statuts de ces attributs, utilisez la page
          <Link href="/admin/settings" className="text-accent hover:underline">
            {" "}Réglages → Définitions d&apos;attributs
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
