"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CloseIcon,
  SearchIcon,
} from "@/src/components/ui/Icons";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

interface SpecialtyExplorerItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortSummary: string;
  keywords: string[];
  attributeScores: Record<string, number>;
  reviewCount: number;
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
    <div className="mt-9">
      <div className="flex flex-col gap-4 border-y border-border py-5">
        <div className="relative max-w-xl">
          <label htmlFor="specialty-search" className="sr-only">
            Rechercher une spécialité
          </label>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            id="specialty-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher par nom, domaine ou mot-clé…"
            className="ui-input min-h-11 pr-10 pl-10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-subtle hover:text-foreground"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap gap-2"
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
                className={`ui-chip min-h-10 cursor-pointer tabular-nums ${
                  isActive
                    ? "border-foreground bg-foreground text-background"
                    : "hover:border-accent hover:text-accent"
                }`}
              >
                <span>{filter.label}</span>
                <span className={isActive ? "opacity-75" : "text-muted"}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-6 text-sm tabular-nums text-muted" aria-live="polite">
        {filteredSpecialties.length} spécialité
        {filteredSpecialties.length === 1 ? "" : "s"}
      </p>

      {filteredSpecialties.length === 0 ? (
        <div className="ui-empty-state mt-4 text-center">
          <h2 className="text-lg font-semibold text-foreground">
            Aucun résultat
          </h2>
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
              className="ui-card has-hover group flex h-full flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span>{getSpecialtyCategoryLabel(specialty.category)}</span>
                  {specialty.reviewCount > 0 && (
                    <span className="font-mono tabular-nums text-accent">
                      {specialty.reviewCount} avis
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-semibold tracking-[-0.015em] text-foreground group-hover:text-accent">
                  {specialty.name}
                </h2>
                {specialty.shortSummary && (
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {specialty.shortSummary}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 pt-2">
                <p className="truncate text-xs text-muted">
                  {specialty.keywords.slice(0, 3).join(" · ")}
                </p>
                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
