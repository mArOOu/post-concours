"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ALGERIAN_SPECIALTIES,
  CANONICAL_ATTRIBUTES,
} from "@/src/constants/medmatchData";
import {
  deleteInterviewAction,
  updateInterviewAction,
} from "./interviewsActions";

type ResidentInterviewRecord = {
  id: string;
  residentInfo: {
    specialtyId: string;
    role?: "resident" | "assistant" | "specialist";
    residentName?: string;
    hospital?: string;
    wilaya?: string;
    year?: string;
    gender?: string;
  };
  objectiveAnswers: Record<string, unknown>;
  subjectiveAnswers: Record<string, unknown>;
  normalizedScores: Record<string, number>;
  approvalStatus: "draft" | "pending-review" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

const SPECIALTY_NAME_BY_ID = new Map(
  ALGERIAN_SPECIALTIES.map((sp) => [sp.slug, sp.name]),
);

const STATUS_LABELS: Record<
  "all" | ResidentInterviewRecord["approvalStatus"],
  string
> = {
  all: "Tous",
  "pending-review": "En attente",
  approved: "Approuvés",
  rejected: "Rejetés",
  draft: "Brouillons",
};

const STATUS_BADGE_STYLES: Record<
  ResidentInterviewRecord["approvalStatus"],
  string
> = {
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
  "pending-review": "bg-amber-50 text-amber-700",
  draft: "bg-muted/20 text-muted",
};

function getConsentBadge(consentChoice: unknown): {
  label: string;
  className: string;
} {
  const norm =
    typeof consentChoice === "string"
      ? consentChoice
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .trim()
      : "";

  if (norm.startsWith("non")) {
    return {
      label: "Stats uniquement",
      className: "bg-slate-100 text-slate-700",
    };
  }
  if (norm.includes("prenom") || norm.includes("initiales")) {
    return {
      label: "Public crédité",
      className: "bg-blue-50 text-blue-700",
    };
  }
  return {
    label: "Public anonyme",
    className: "bg-emerald-50 text-emerald-700",
  };
}

function getRoleLabel(role?: ResidentInterviewRecord["residentInfo"]["role"]) {
  if (role === "resident") return "Résident(e)";
  if (role === "assistant") return "Assistant(e)";
  if (role === "specialist") return "Spécialiste";
  return "Médecin";
}

function getText(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

export default function InterviewsClient({
  interviews,
}: {
  interviews: ResidentInterviewRecord[];
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<
    "all" | ResidentInterviewRecord["approvalStatus"]
  >("pending-review");
  const [search, setSearch] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const counts: Record<
    "all" | ResidentInterviewRecord["approvalStatus"],
    number
  > = {
    all: interviews.length,
    "pending-review": interviews.filter(
      (iv) => iv.approvalStatus === "pending-review",
    ).length,
    approved: interviews.filter((iv) => iv.approvalStatus === "approved").length,
    rejected: interviews.filter((iv) => iv.approvalStatus === "rejected").length,
    draft: interviews.filter((iv) => iv.approvalStatus === "draft").length,
  };

  const filtered = interviews.filter((iv) => {
    if (statusFilter !== "all" && iv.approvalStatus !== statusFilter) {
      return false;
    }
    if (search.trim()) {
      const r = iv.residentInfo;
      const specialtyName = SPECIALTY_NAME_BY_ID.get(r.specialtyId) ?? "";
      const haystack = [
        specialtyName,
        r.specialtyId,
        r.residentName,
        r.hospital,
        r.wilaya,
        r.year,
        iv.id,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search.toLowerCase().trim())) return false;
    }
    return true;
  });

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setError(null);
    setBusyIds((prev) => new Set(prev).add(id));
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Une erreur est survenue.",
      );
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleStatusChange = (
    id: string,
    approvalStatus: ResidentInterviewRecord["approvalStatus"],
  ) =>
    runAction(id, () => updateInterviewAction(id, { approvalStatus }));

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer définitivement cet avis ?")) return;
    void runAction(id, () => deleteInterviewAction(id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          Avis de résidents, assistants et spécialistes
        </h1>
        <p className="mt-1 text-sm text-muted">
          Relisez chaque retour avant validation. La validation met
          automatiquement à jour les notes moyennes de la spécialité.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(
          ["pending-review", "approved", "rejected", "draft", "all"] as const
        ).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
              statusFilter === status
                ? "border-accent bg-accent text-accent-foreground"
                : "border-border bg-white/60 text-muted hover:border-accent"
            }`}
          >
            {STATUS_LABELS[status]} ({counts[status]})
          </button>
        ))}

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher spécialité, wilaya…"
          className="ui-input ml-auto h-10 w-full text-sm sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="ui-empty-state">
          <p className="text-sm text-muted">
            Aucun avis dans cette catégorie.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((iv) => {
            const r = iv.residentInfo;
            const specialtyName =
              SPECIALTY_NAME_BY_ID.get(r.specialtyId) ?? r.specialtyId;
            const consent = getConsentBadge(iv.subjectiveAnswers?.consentChoice);
            const overallRating = getText(iv.subjectiveAnswers?.overallRating);
            const isBusy = busyIds.has(iv.id);

            const writtenSections = [
              { label: "Journée type", value: getText(iv.subjectiveAnswers?.typicalDay) },
              { label: "Points forts", value: getText(iv.subjectiveAnswers?.pros) },
              { label: "Points faibles", value: getText(iv.subjectiveAnswers?.cons) },
              { label: "Profil à éviter", value: getText(iv.subjectiveAnswers?.whoShouldAvoid) },
              { label: "Conseil", value: getText(iv.subjectiveAnswers?.advice) },
              { label: "Refaire ce choix ?", value: getText(iv.subjectiveAnswers?.wouldChooseAgain) },
            ].filter(
              (item): item is { label: string; value: string } =>
                item.value !== null,
            );

            return (
              <article
                key={iv.id}
                className="ui-card rounded-xl border border-border/40 bg-white/50 p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">
                        {specialtyName}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[iv.approvalStatus]}`}
                      >
                        {STATUS_LABELS[iv.approvalStatus]}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${consent.className}`}
                      >
                        {consent.label}
                      </span>
                      {overallRating && (
                        <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                          {overallRating} / 5
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      <span>{getRoleLabel(r.role)}</span>
                      {r.year && <span>{r.year}</span>}
                      {r.wilaya && <span>{r.wilaya}</span>}
                      {r.hospital && <span>{r.hospital}</span>}
                      {r.residentName && <span>Crédit : {r.residentName}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {iv.approvalStatus !== "approved" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(iv.id, "approved")}
                        className="ui-button ui-button-primary min-h-9 px-4 py-1.5 text-xs disabled:opacity-50"
                      >
                        {isBusy ? "..." : "Valider"}
                      </button>
                    )}
                    {iv.approvalStatus !== "rejected" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(iv.id, "rejected")}
                        className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs text-red-600 disabled:opacity-50"
                      >
                        Rejeter
                      </button>
                    )}
                    {iv.approvalStatus !== "pending-review" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(iv.id, "pending-review")
                        }
                        className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs disabled:opacity-50"
                      >
                        En attente
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(iv.id)}
                      className="ui-button ui-button-ghost min-h-9 px-3 py-1.5 text-xs text-red-600 disabled:opacity-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>

                <details className="mt-4 rounded-lg border border-border/40 bg-white/40 p-3">
                  <summary className="cursor-pointer text-sm font-medium">
                    Voir le détail (textes &amp; 12 notes)
                  </summary>
                  <div className="mt-3 space-y-4">
                    {writtenSections.length > 0 && (
                      <dl className="grid gap-3 sm:grid-cols-2">
                        {writtenSections.map((section) => (
                          <div key={section.label}>
                            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                              {section.label}
                            </dt>
                            <dd className="mt-1 whitespace-pre-line text-sm">
                              {section.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                      {CANONICAL_ATTRIBUTES.map((attr) => (
                        <div
                          key={attr.id}
                          className="rounded-lg border border-border/30 bg-background/60 px-2.5 py-1.5 text-xs"
                        >
                          <span className="block truncate text-muted">
                            {attr.name}
                          </span>
                          <span className="font-semibold">
                            {iv.normalizedScores?.[attr.id] ?? "—"} / 5
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
