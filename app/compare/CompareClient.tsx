"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CANONICAL_ATTRIBUTES } from "@/src/constants/medmatchData";

type CompareSpecialty = {
  id: string;
  slug: string;
  name: string;
  category: string;
  overview: string;
  residency: string;
  pros: string[];
  cons: string[];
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
  initialLeftSlug,
  initialRightSlug,
}: {
  specialties: CompareSpecialty[];
  attributes: CompareAttribute[];
  initialLeftSlug?: string;
  initialRightSlug?: string;
}) {
  const router = useRouter();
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
          Add at least two active specialties to compare them.
        </p>
        <Link
          href="/admin/specialties"
          className="ui-button ui-button-primary mt-5"
        >
          Open specialty editor
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <label className="block space-y-2">
          <span className="text-sm font-medium">First specialty</span>
          <select
            value={leftId}
            onChange={(event) => selectLeft(event.target.value)}
            className="ui-select w-full"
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
          aria-label="Swap specialties"
          onClick={() => {
            setLeftId(rightId);
            setRightId(leftId);
            syncCompareUrl(rightId, leftId);
          }}
          className="ui-button ui-button-secondary justify-center"
        >
          <span aria-hidden="true">⇄</span>
          <span className="sm:sr-only">Swap</span>
        </button>

        <label className="block space-y-2">
          <span className="text-sm font-medium">Second specialty</span>
          <select
            value={rightId}
            onChange={(event) => selectRight(event.target.value)}
            className="ui-select w-full"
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
        {[left, right].map((specialty) => (
          <section key={specialty.id} className="ui-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  {specialty.category}
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {specialty.name}
                </h2>
              </div>
              <Link
                href={`/specialties/${specialty.slug}`}
                className="text-sm text-accent hover:underline"
              >
                View profile
              </Link>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              {specialty.overview}
            </p>
          </section>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border/40 bg-white/40">
        <div className="grid grid-cols-[1fr_1fr_1fr] border-b border-border/40 bg-muted/20 px-4 py-3 text-sm font-medium">
          <span>Dimension</span>
          <span className="text-center">{left.name}</span>
          <span className="text-center">{right.name}</span>
        </div>
        {dimensions.map(({ id, name }) => {
          const leftScore = score(left, id);
          const rightScore = score(right, id);
          return (
            <div
              key={id}
              className="grid grid-cols-[1fr_1fr_1fr] items-center gap-3 border-b border-border/20 px-4 py-4 last:border-b-0"
            >
              <span className="text-sm text-muted">{name}</span>
              {[leftScore, rightScore].map((value, index) => {
                const clamped = Math.max(0, Math.min(5, value));
                const formatted = Number.isInteger(clamped)
                  ? String(clamped)
                  : clamped.toFixed(1);
                return (
                  <div
                    key={`${id}-${index}`}
                    className="flex items-center gap-2"
                  >
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted/20">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${clamped * 20}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-sm font-semibold">
                      {formatted}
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
            <h2 className="text-lg font-semibold">Training and trade-offs</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {specialty.residency}
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-emerald-700">
                  Strengths
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-muted">
                  {specialty.pros.slice(0, 3).map((item) => (
                    <li key={item}>+ {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-red-700">
                  Trade-offs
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
