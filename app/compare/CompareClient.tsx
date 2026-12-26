"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRightIcon, SwapIcon } from "@/src/components/ui/Icons";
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
    const resolvedLeftId =
      findSpecialty(specialties, initialLeftSlug)?.id ??
      specialties[0]?.id ??
      "";
    return getInitialRightId(specialties, initialRightSlug, resolvedLeftId);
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
      <div className="ui-empty-state mt-8 text-center">
        <p className="text-muted">
          Il faut au moins deux spécialités disponibles pour les comparer.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-9 space-y-6">
      <div className="grid items-end gap-3 border-y border-border py-5 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-muted">
            Première spécialité
          </span>
          <select
            value={leftId}
            onChange={(event) => selectLeft(event.target.value)}
            className="ui-select min-h-11 w-full"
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
          className="ui-button ui-button-secondary min-h-11 justify-center"
        >
          <SwapIcon className="h-4 w-4" />
          <span className="sm:sr-only">Inverser</span>
        </button>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-muted">
            Deuxième spécialité
          </span>
          <select
            value={rightId}
            onChange={(event) => selectRight(event.target.value)}
            className="ui-select min-h-11 w-full"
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
            <section key={specialty.id} className="ui-card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-muted">
                    {getSpecialtyCategoryLabel(specialty.category)}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-normal text-foreground sm:text-3xl">
                    {specialty.name}
                  </h2>
                  <span
                    className={`mt-2.5 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getEvidenceBadgeClass(evidence.tone)}`}
                  >
                    {evidence.label} · {evidence.countLabel}
                  </span>
                </div>
                <Link
                  href={`/specialties/${specialty.slug}`}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 text-sm font-semibold text-accent hover:underline"
                >
                  <span>Fiche</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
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
        className="ui-card overflow-hidden"
        aria-label="Comparaison des 12 critères"
      >
        <div className="hidden grid-cols-[minmax(13rem,1.2fr)_1fr_1fr] border-b border-border bg-surface-subtle px-5 py-3 text-xs font-semibold text-muted md:grid">
          <span>Critère</span>
          <span className="text-center">{left.name}</span>
          <span className="text-center">{right.name}</span>
        </div>
        <div className="divide-y divide-border">
          {dimensions.map(({ id, name }) => {
            const leftScore = score(left, id);
            const rightScore = score(right, id);
            return (
              <div
                key={id}
                className="grid gap-3 px-5 py-4 md:grid-cols-[minmax(13rem,1.2fr)_1fr_1fr] md:items-center md:gap-6"
              >
                <h3 className="text-sm font-medium text-foreground">{name}</h3>
                {[
                  { specialty: left, value: leftScore, other: rightScore },
                  { specialty: right, value: rightScore, other: leftScore },
                ].map(({ specialty, value, other }) => {
                  const clamped = Math.max(0, Math.min(5, value));
                  const formatted = Number.isInteger(clamped)
                    ? String(clamped)
                    : clamped.toFixed(1);
                  const isHigher = clamped > other;
                  return (
                    <div
                      key={`${id}-${specialty.id}`}
                      className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3 md:flex"
                    >
                      <span className="truncate text-xs text-muted md:hidden">
                        {specialty.name}
                      </span>
                      <div
                        className="h-2 flex-1 overflow-hidden rounded-full bg-surface-subtle"
                        role="progressbar"
                        aria-label={`${specialty.name} : ${name}`}
                        aria-valuemin={1}
                        aria-valuemax={5}
                        aria-valuenow={clamped}
                      >
                        <div
                          className={`h-full rounded-full ${
                            isHigher ? "bg-accent" : "bg-foreground/30"
                          }`}
                          style={{ width: `${clamped * 20}%` }}
                        />
                      </div>
                      <span
                        className={`w-11 shrink-0 text-right font-mono text-xs tabular-nums ${
                          isHigher
                            ? "font-semibold text-accent"
                            : "text-muted"
                        }`}
                      >
                        {formatted} / 5
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {[left, right].map((specialty) => (
          <section key={`${specialty.id}-details`} className="ui-card p-6">
            <h2 className="text-base font-semibold text-foreground">
              {specialty.name} · Formation et points clés
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-muted">
              {specialty.residency}
            </p>
            <div className="mt-5 grid gap-5 border-t border-border pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold text-[var(--status-success-fg)]">
                  Points forts
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm text-foreground/85">
                  {specialty.pros.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--success)]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[var(--status-danger-fg)]">
                  Points faibles
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm text-foreground/85">
                  {specialty.cons.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--danger)]"
                      />
                      <span>{item}</span>
                    </li>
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
