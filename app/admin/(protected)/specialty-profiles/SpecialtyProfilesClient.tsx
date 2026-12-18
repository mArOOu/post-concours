"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
  specialties: (SpecialtyRecord & { attributeScores?: SpecialtyAttributeScores })[];
  attributes?: AttributeColumn[];
}) {
  const router = useRouter();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [scoreOverrides, setScoreOverrides] = useState<
    Record<string, Record<string, number>>
  >({});

  const activeAttributes: AttributeColumn[] =
    attributes && attributes.length > 0
      ? attributes
      : CANONICAL_ATTRIBUTES.map((attr) => ({ id: attr.id, name: attr.name }));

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

  const categories: Record<string, { label: string; cls: string }> = {
    medical: { label: "Med", cls: "bg-emerald-50 text-emerald-600" },
    surgical: { label: "Surg", cls: "bg-orange-50 text-orange-600" },
    diagnostic: { label: "Diag", cls: "bg-blue-50 text-blue-600" },
    other: { label: "Autre", cls: "bg-purple-50 text-purple-600" },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          Profils de spécialité
        </h1>
        <p className="mt-1 text-sm text-muted">
          Définissez le profil de chaque spécialité sur {activeAttributes.length} dimensions (1-5). Ces valeurs sont utilisées par le moteur de scoring.
          Le questionnaire du candidat est comparé à ces profils pour produire un score de Matching.
        </p>
      </div>

      {specialties.length === 0 ? (
        <div className="ui-empty-state">
          <p className="text-sm text-muted">
            Aucune spécialité. Créez-en d&apos;abord sur la page Spécialités.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border/40 bg-white/30">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/50 bg-muted/30">
                <th className="w-[220px] px-4 py-3 text-left font-medium text-foreground/60">
                  Spécialité
                </th>
                {activeAttributes.map((a) => (
                  <th
                    key={a.id}
                    className="px-3 py-3 text-center font-medium text-foreground/60">
                    <div className="whitespace-nowrap text-xs">
                      <span className="block leading-tight">{a.name}</span>
                    </div>
                  </th>
                ))}
                <th className="px-4 py-3 text-center font-medium text-foreground/60">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {specialties.map((sp) => {
                const scores = {
                  ...(sp.attributeScores ?? {}),
                  ...(scoreOverrides[sp.id] ?? {}),
                };
                const cat = categories[sp.category ?? ""] ?? {
                  label: "?",
                  cls: "bg-muted text-muted",
                };
                return (
                  <tr
                    key={sp.id}
                    className="border-b border-border/20 transition-colors hover:bg-white/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 min-w-6 items-center justify-center rounded-md px-1 ${cat.cls} text-[10px] font-bold`}>
                          {cat.label}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {sp.name}
                          </p>
                          <p className="flex items-center gap-1 text-[11px] text-muted">
                            {sp.slug}
                            {sp.active === false && (
                              <span className="ml-1 inline-flex h-4 items-center rounded-full bg-red-50 px-1.5 text-[10px] text-red-500">
                                Inactif
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    {activeAttributes.map((a) => {
                      const val = scores[a.id] ?? 3;
                      const roundedVal = Math.min(
                        5,
                        Math.max(1, Math.round(val)),
                      );
                      const isSaving = savingId === sp.id;
                      return (
                        <td key={a.id} className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <select
                              value={roundedVal}
                              onChange={(e) => {
                                const nv = parseInt(e.target.value, 10);
                                if (!isNaN(nv) && nv >= 1 && nv <= 5) {
                                  void handleScoreChange(sp.id, a.id, nv);
                                }
                              }}
                              disabled={isSaving}
                              className="ui-select inline-flex h-8 w-16 cursor-pointer items-center justify-center rounded-lg border border-border/60 bg-white text-center text-xs font-medium text-foreground shadow-sm disabled:opacity-50">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                  {n}
                                </option>
                              ))}
                            </select>
                            {!Number.isInteger(val) && (
                              <span
                                title="Moyenne issue des avis résidents"
                                className="text-[10px] text-muted">
                                ({val.toFixed(1)})
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-center">
                      {sp.active === false ? (
                        <span className="inline-flex h-6 items-center rounded-full bg-red-50 px-2 text-xs text-red-500">
                          Inactif
                        </span>
                      ) : (
                        <span className="inline-flex h-6 items-center rounded-full bg-emerald-50 px-2 text-xs text-emerald-600">
                          Actif
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <section className="rounded-xl border border-border/40 bg-muted/20 p-5">
        <h3 className="mb-3 text-sm font-medium">Comment lire ce tableau</h3>
        <ul className="space-y-2 text-sm text-muted">
          <li>
            • Chaque valeur est sur une échelle de <strong>1 à 5</strong>.
          </li>
          <li>
            • <strong>1</strong> = la spécialité incarne très peu cette dimension.
          </li>
          <li>
            • <strong>5</strong> = la spécialité incarne très fortement cette dimension.
          </li>
          <li>
            • Le moteur de scoring compare les réponses du candidat (axes 1-5) aux profils de spécialité.
          </li>
          <li>
            • Les valeurs entre parenthèses indiquent une moyenne exacte issue de l&apos;enquête résidents.
          </li>
        </ul>
      </section>
    </div>
  );
}
