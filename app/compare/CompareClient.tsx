"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";
import {
  getEvidenceBadgeClass,
  getEvidenceLevel,
} from "@/src/utils/evidence";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";

type CompareSpecialty = {
  id: string;
  slug: string;
  name: string;
  category: string;
  overview: string;
  residency: string;
  pros: string[];
  cons: string[];
  reviewCount?: number;
  attributeScores?: Record<string, number>;
};

type CompareAttribute = {
  id: string;
  name: string;
};

function findSpecialty(
  specialties: CompareSpecialty[],
  slugOrId?: string,
) {
  return specialties.find(
    (specialty) =>
      specialty.slug === slugOrId || specialty.id === slugOrId,
  );
}

function getInitialRightId(
  specialties: CompareSpecialty[],
  initialRightSlug: string | undefined,
  leftId: string,
) {
  const requested = findSpecialty(specialties, initialRightSlug);
  if (requested && requested.id !== leftId) return requested.id;
  return (
    specialties.find((specialty) => specialty.id !== leftId)?.id ??
    requested?.id ??
    ""
  );
}

function score(specialty: CompareSpecialty, attribute: string) {
  return specialty.attributeScores?.[attribute] ?? 3;
}

export default function CompareClient({
  specialties,
  attributes,
}: {
  specialties: CompareSpecialty[];
  attributes: CompareAttribute[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialLeftSlug = searchParams.get("left") ?? undefined;
  const initialRightSlug = searchParams.get("right") ?? undefined;
  const [leftId, setLeftId] = useState(
    () =>
      findSpecialty(specialties, initialLeftSlug)?.id ??
      specialties[0]?.id ??
      "",
  );
  const [rightId, setRightId] = useState(() => {
    const leftId =
      findSpecialty(specialties, initialLeftSlug)?.id ??
      specialties[0]?.id ??
      "";
    return getInitialRightId(specialties, initialRightSlug, leftId);
  });
  const left = specialties.find((specialty) => specialty.id === leftId);
  const right = specialties.find((specialty) => specialty.id === rightId);
  const dimensions =
    attributes.length > 0
      ? attributes
      : CANONICAL_ATTRIBUTES.map(({ id, name }) => ({ id, name }));

  const syncCompareUrl = (nextLeftId: string, nextRightId: string) => {
    const nextLeft = specialties.find((specialty) => specialty.id === nextLeftId);
    const nextRight = specialties.find((specialty) => specialty.id === nextRightId);
    if (nextLeft && nextRight) {
      router.replace(
        `/compare?left=${encodeURIComponent(nextLeft.slug)}&right=${encodeURIComponent(nextRight.slug)}`,
        { scroll: false },
      );
    }
  };

  const selectLeft = (id: string) => {
    let nextRightId = rightId;
    if (specialties.length >= 2 && id === rightId) {
      nextRightId =
        specialties.find((specialty) => specialty.id !== id)?.id ?? id;
      setRightId(nextRightId);
    }
    setLeftId(id);
    syncCompareUrl(id, nextRightId);
  };

  const selectRight = (id: string) => {
    let nextLeftId = leftId;
    if (specialties.length >= 2 && id === leftId) {
      nextLeftId =
        specialties.find((specialty) => specialty.id !== id)?.id ?? id;
      setLeftId(nextLeftId);
    }
    setRightId(id);
    syncCompareUrl(nextLeftId, id);
  };

  if (!left || !right) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-border p-8 text-center">
        <p className="text-muted">
          Il faut au moins deux spécialités disponibles pour les comparer.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block space-y-2">
          <span className="text-sm font-medium">Première spécialité</span>
          <select
            value={leftId}
            onChange={(event) => selectLeft(event.target.value)}
            className="ui-select min-h-12 w-full"
          >
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          aria-label="Inverser les spécialités"
          onClick={() => {
            setLeftId(rightId);
            setRightId(leftId);
            syncCompareUrl(rightId, leftId);
          }}
          className="ui-button ui-button-secondary justify-center"
        >
          <span aria-hidden="true">⇄</span>
          <span className="sm:sr-only">Inverser</span>
        </button>

        <label className="block space-y-2">
          <span className="text-sm font-medium">Deuxième spécialité</span>
          <select
            value={rightId}
            onChange={(event) => selectRight(event.target.value)}
            className="ui-select min-h-12 w-full"
          >
            {specialties.map((specialty) => (
              <option key={specialty.id} value={specialty.id}>
                {specialty.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[left, right].map((specialty) => {
          const evidence = getEvidenceLevel(specialty.reviewCount ?? 0);
          return (
          <section key={specialty.id} className="ui-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  {getSpecialtyCategoryLabel(specialty.category)}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {specialty.name}
                </h2>
                <span
                  className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getEvidenceBadgeClass(evidence.tone)}`}
                >
                  {evidence.label} · {evidence.countLabel}
                </span>
              </div>
              <Link
                href={`/specialties/${specialty.slug}`}
                className="inline-flex min-h-12 items-center text-sm text-accent hover:underline"
              >
                Voir la fiche
              </Link>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              {specialty.overview}
            </p>
          </section>
          );
        })}
      </div>

      <section
        className="space-y-3 md:space-y-0 md:overflow-hidden md:rounded-2xl md:border md:border-border/40 md:bg-white/40"
        aria-label="Comparaison des 12 critères"
      >
        <div className="hidden grid-cols-[minmax(12rem,1fr)_1fr_1fr] border-b border-border/40 bg-muted/20 px-4 py-3 text-sm font-medium md:grid">
          <span>Critère</span>
          <span className="text-center">{left.name}</span>
          <span className="text-center">{right.name}</span>
        </div>
        {dimensions.map(({ id, name }) => {
          const leftScore = score(left, id);
          const rightScore = score(right, id);
          return (
            <div
              key={id}
              className="grid gap-3 rounded-xl border border-border/40 bg-white/40 p-4 md:items-center md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:border-border/20 md:p-4 last:md:border-b-0 md:grid-cols-[minmax(12rem,1fr)_1fr_1fr]"
            >
              <h3 className="text-sm font-semibold md:font-medium md:text-muted">
                {name}
              </h3>
              {[
                { specialty: left, value: leftScore },
                { specialty: right, value: rightScore },
              ].map(({ specialty, value }) => {
                const clamped = Math.max(0, Math.min(5, value));
                const formatted = Number.isInteger(clamped)
                  ? String(clamped)
                  : clamped.toFixed(1);
                return (
                  <div
                    key={`${id}-${specialty.id}`}
                    className="grid grid-cols-[minmax(0,6.5rem)_1fr_auto] items-center gap-2 md:flex"
                  >
                    <span className="truncate text-xs text-muted md:hidden">
                      {specialty.name}
                    </span>
                    <div
                      className="h-2 flex-1 overflow-hidden rounded-full bg-muted/20"
                      role="progressbar"
                      aria-label={`${specialty.name} : ${name}`}
                      aria-valuemin={1}
                      aria-valuemax={5}
                      aria-valuenow={clamped}
                    >
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${clamped * 20}%` }}
                      />
                    </div>
                    <span className="whitespace-nowrap text-right text-sm font-semibold">
                      {formatted} / 5
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {[left, right].map((specialty) => (
          <section key={`${specialty.id}-details`} className="ui-card p-5">
            <h2 className="text-lg font-semibold">Formation et points clés</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {specialty.residency}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-emerald-700">
                  Points forts
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {specialty.pros.slice(0, 3).map((item) => (
                    <li key={item}>+ {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-red-700">
                  Points faibles
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {specialty.cons.slice(0, 3).map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
