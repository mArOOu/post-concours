"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

interface SpecialtyExplorerItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortSummary: string;
  keywords: string[];
  attributeScores: Record<string, number>;
  source: string;
}

interface SpecialtiesExplorerClientProps {
  specialties: SpecialtyExplorerItem[];
}

const CATEGORY_FILTERS = [
  { id: "all", label: "Toutes" },
  { id: "medical", label: "Médicales" },
  { id: "surgical", label: "Chirurgicales" },
  { id: "diagnostic", label: "Diagnostiques" },
  { id: "other", label: "Autres / Santé publique" },
] as const;

export default function SpecialtiesExplorerClient({
  specialties,
}: SpecialtiesExplorerClientProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<(typeof CATEGORY_FILTERS)[number]["id"]>("all");

  const filteredSpecialties = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    return specialties.filter((specialty) => {
      const matchesCategory =
        category === "all" || specialty.category === category;
      const searchableText = [
        specialty.name,
        specialty.shortSummary,
        ...specialty.keywords,
      ]
        .join(" ")
        .toLocaleLowerCase("fr");

      return matchesCategory && (!query || searchableText.includes(query));
    });
  }, [category, search, specialties]);

  const resetFilters = () => {
    setSearch("");
    setCategory("all");
  };

  return (
    <div className="mt-8">
      <label className="block">
        <span className="text-sm font-medium">Rechercher une spécialité</span>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Nom, domaine ou mot-clé..."
          className="ui-input mt-2 min-h-12 w-full"
        />
      </label>

      <div
        className="mt-5 flex flex-wrap gap-2"
        aria-label="Filtrer par catégorie"
      >
        {CATEGORY_FILTERS.map((filter) => {
          const count =
            filter.id === "all"
              ? specialties.length
              : specialties.filter(
                  (specialty) => specialty.category === filter.id,
                ).length;
          const isActive = category === filter.id;

          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setCategory(filter.id)}
              className={`ui-chip min-h-12 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isActive
                  ? "border-accent bg-accent text-accent-foreground"
                  : "hover:border-accent"
              }`}
            >
              {filter.label} ({count})
            </button>
          );
        })}
      </div>

      <p className="mt-6 text-sm text-muted" aria-live="polite">
        {filteredSpecialties.length} spécialité
        {filteredSpecialties.length === 1 ? "" : "s"}
      </p>

      {filteredSpecialties.length === 0 ? (
        <div className="ui-card mt-4 p-8 text-center">
          <h2 className="text-lg font-semibold">Aucun résultat</h2>
          <p className="mt-2 text-sm text-muted">
            Aucune spécialité ne correspond à ces filtres.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="ui-button ui-button-secondary mt-5"
          >
            Réinitialiser
          </button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSpecialties.map((specialty) => (
            <Link
              key={specialty.id}
              href={`/specialties/${specialty.slug}`}
              className="ui-card has-hover p-5"
            >
              <div className="mb-3">
                <h2 className="text-xl font-semibold">{specialty.name}</h2>
                <span className="mt-1 text-xs uppercase tracking-wider text-muted">
                  {getSpecialtyCategoryLabel(specialty.category)}
                </span>
              </div>
              {specialty.shortSummary && (
                <p className="text-sm leading-relaxed text-muted">
                  {specialty.shortSummary}
                </p>
              )}
              {specialty.keywords.length > 0 && (
                <p className="mt-3 text-xs text-muted">
                  {specialty.keywords.join(" · ")}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
