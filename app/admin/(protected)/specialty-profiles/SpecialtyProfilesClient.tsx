"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/src/components/ui/Icons";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import { updateProfileScoreAction } from "../scores/scoresActions";

type SpecialtyRecord = {
  id: string;
  name: string;
  slug: string;
  category: string;
  active: boolean;
  shortSummary?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

type SpecialtyAttributeScores = Record<string, number>;

type AttributeColumn = {
  id: string;
  name: string;
};

export default function SpecialtyProfilesClient({
  specialties,
  attributes,
}: {
  specialties: (SpecialtyRecord & {
    attributeScores?: SpecialtyAttributeScores;
  })[];
  attributes?: AttributeColumn[];
}) {
  const router = useRouter();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [scoreOverrides, setScoreOverrides] = useState<
    Record<string, Record<string, number>>
  >({});

  const activeAttributes: AttributeColumn[] =
    attributes && attributes.length > 0
      ? attributes
      : CANONICAL_ATTRIBUTES.map((attr) => ({ id: attr.id, name: attr.name }));

  const filtered = specialties.filter((sp) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      sp.name.toLowerCase().includes(q) || sp.slug.toLowerCase().includes(q)
    );
  });

  const handleScoreChange = async (
    specialtyId: string,
    attrId: string,
    value: number,
  ) => {
    setSavingId(specialtyId);
    setScoreOverrides((prev) => ({
      ...prev,
      [specialtyId]: {
        ...(prev[specialtyId] ?? {}),
        [attrId]: value,
      },
    }));

    try {
      await updateProfileScoreAction(specialtyId, attrId, value);
      router.refresh();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
          Profils 12D
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Ajustez le profil de chaque spécialité sur {activeAttributes.length}{" "}
          dimensions (1–5). Les valeurs décimales proviennent des avis terrain
          pondérés.
        </p>
      </header>

      <div className="relative max-w-sm">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une spécialité…"
          className="ui-input h-10 pl-9 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">Aucune spécialité trouvée.</p>
        </div>
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 min-w-[200px] border-r border-border bg-surface-subtle">
                    Spécialité
                  </th>
                  {activeAttributes.map((a) => (
                    <th key={a.id} className="text-center">
                      <span className="block whitespace-nowrap text-xs">
                        {a.name}
                      </span>
                    </th>
                  ))}
                  <th className="text-center">Statut</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sp) => {
                  const scores = {
                    ...(sp.attributeScores ?? {}),
                    ...(scoreOverrides[sp.id] ?? {}),
                  };
                  const isSaving = savingId === sp.id;
                  return (
                    <tr key={sp.id}>
                      <td className="sticky left-0 z-10 border-r border-border bg-surface">
                        <p className="truncate font-medium text-foreground">
                          {sp.name}
                        </p>
                        <p className="font-mono text-[11px] text-muted">
                          {sp.slug}
                        </p>
                      </td>
                      {activeAttributes.map((a) => {
                        const val = scores[a.id] ?? 3;
                        const roundedVal = Math.min(
                          5,
                          Math.max(1, Math.round(val)),
                        );
                        return (
                          <td key={a.id} className="text-center">
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <select
                                value={roundedVal}
                                onChange={(e) => {
                                  const nv = parseInt(e.target.value, 10);
                                  if (!isNaN(nv) && nv >= 1 && nv <= 5) {
                                    void handleScoreChange(sp.id, a.id, nv);
                                  }
                                }}
                                disabled={isSaving}
                                className="ui-select h-8 w-14 cursor-pointer px-1.5 py-0 text-center font-mono text-xs tabular-nums disabled:opacity-50"
                              >
                                {[1, 2, 3, 4, 5].map((n) => (
                                  <option key={n} value={n}>
                                    {n}
                                  </option>
                                ))}
                              </select>
                              {!Number.isInteger(val) && (
                                <span
                                  title="Moyenne pondérée issue des avis terrain"
                                  className="font-mono text-[10px] tabular-nums text-muted"
                                >
                                  {val.toFixed(1)}
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                      <td className="text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                            sp.active === false
                              ? "ui-status-danger"
                              : "ui-status-success"
                          }`}
                        >
                          {sp.active === false ? "Inactif" : "Actif"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
