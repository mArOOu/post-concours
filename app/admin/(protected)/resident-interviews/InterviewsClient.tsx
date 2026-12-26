"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/src/components/ui/Icons";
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
    creditApproved?: boolean;
    hospital?: string;
    wilaya?: string;
    year?: string;
    gender?: string;
  };
  objectiveAnswers: Record<string, unknown>;
  subjectiveAnswers: Record<string, unknown>;
  normalizedScores: Record<string, number>;
  originalSnapshot?: {
    residentInfo: ResidentInterviewRecord["residentInfo"];
    subjectiveAnswers: Record<string, unknown>;
    savedAt?: Date;
  };
  approvalStatus: "draft" | "pending-review" | "approved" | "rejected";
  approvedBy?: string;
  approvedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

type EditDraft = {
  hospital: string;
  wilaya: string;
  typicalDay: string;
  pros: string;
  cons: string;
  whoShouldAvoid: string;
  advice: string;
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
  approved: "ui-status-success",
  rejected: "ui-status-danger",
  "pending-review": "ui-status-warning",
  draft: "ui-status-neutral",
};

function getConsentBadge(
  consentChoice: unknown,
  creditApproved?: boolean,
): {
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
      label: "Anonyme (sans lieu)",
      className: "ui-status-neutral",
    };
  }
  if (
    creditApproved === true ||
    norm.includes("prenom") ||
    norm.includes("initiales")
  ) {
    return {
      label: "Public crédité",
      className: "ui-status-info",
    };
  }
  return {
    label: "Public anonyme",
    className: "ui-status-success",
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

function createEditDraft(iv: ResidentInterviewRecord): EditDraft {
  return {
    hospital: iv.residentInfo.hospital ?? "",
    wilaya: iv.residentInfo.wilaya ?? "",
    typicalDay: getText(iv.subjectiveAnswers?.typicalDay) ?? "",
    pros: getText(iv.subjectiveAnswers?.pros) ?? "",
    cons: getText(iv.subjectiveAnswers?.cons) ?? "",
    whoShouldAvoid: getText(iv.subjectiveAnswers?.whoShouldAvoid) ?? "",
    advice: getText(iv.subjectiveAnswers?.advice) ?? "",
  };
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);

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
  ) => runAction(id, () => updateInterviewAction(id, { approvalStatus }));

  const handleSaveEdit = async (
    iv: ResidentInterviewRecord,
    andApprove: boolean,
  ) => {
    if (!editDraft) return;
    await runAction(iv.id, async () => {
      const nextResidentInfo = {
        ...iv.residentInfo,
        hospital: editDraft.hospital.trim(),
        wilaya: editDraft.wilaya.trim(),
      };
      const nextSubjectiveAnswers = {
        ...iv.subjectiveAnswers,
        typicalDay: editDraft.typicalDay.trim(),
        pros: editDraft.pros.trim(),
        cons: editDraft.cons.trim(),
        whoShouldAvoid: editDraft.whoShouldAvoid.trim(),
        advice: editDraft.advice.trim(),
      };

      await updateInterviewAction(iv.id, {
        residentInfo: nextResidentInfo,
        subjectiveAnswers: nextSubjectiveAnswers,
        ...(andApprove ? { approvalStatus: "approved" as const } : {}),
      });
      setEditingId(null);
      setEditDraft(null);
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Supprimer définitivement cet avis ?")) return;
    void runAction(id, () => deleteInterviewAction(id));
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
          Avis terrain
        </h1>
        <p className="mt-1 text-sm text-muted">
          Relisez et modifiez si besoin chaque retour avant validation. La
          version originale est toujours conservée.
        </p>
      </header>

      {error && (
        <div role="alert" className="ui-error-state p-3.5 text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-y border-border py-4">
        {(
          ["pending-review", "approved", "rejected", "draft", "all"] as const
        ).map((status) => {
          const isActive = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isActive}
              onClick={() => setStatusFilter(status)}
              className={`ui-chip min-h-9 cursor-pointer tabular-nums ${
                isActive
                  ? "border-foreground bg-foreground text-background"
                  : "hover:border-accent hover:text-accent"
              }`}
            >
              <span>{STATUS_LABELS[status]}</span>
              <span className={isActive ? "opacity-75" : "text-muted"}>
                {counts[status]}
              </span>
            </button>
          );
        })}

        <div className="relative ml-auto w-full sm:w-64">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher spécialité, hôpital…"
            className="ui-input h-10 pl-9 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">
            Aucun avis dans cette catégorie.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((iv) => {
            const r = iv.residentInfo;
            const specialtyName =
              SPECIALTY_NAME_BY_ID.get(r.specialtyId) ?? r.specialtyId;
            const consent = getConsentBadge(
              iv.subjectiveAnswers?.consentChoice,
              r.creditApproved,
            );
            const overallRating = getText(iv.subjectiveAnswers?.overallRating);
            const isBusy = busyIds.has(iv.id);
            const isEditing = editingId === iv.id && editDraft !== null;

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

            const originalSections = iv.originalSnapshot
              ? [
                  {
                    label: "Hôpital original",
                    value: getText(iv.originalSnapshot.residentInfo?.hospital),
                  },
                  {
                    label: "Journée type (original)",
                    value: getText(iv.originalSnapshot.subjectiveAnswers?.typicalDay),
                  },
                  {
                    label: "Points forts (original)",
                    value: getText(iv.originalSnapshot.subjectiveAnswers?.pros),
                  },
                  {
                    label: "Points faibles (original)",
                    value: getText(iv.originalSnapshot.subjectiveAnswers?.cons),
                  },
                  {
                    label: "Profil à éviter (original)",
                    value: getText(iv.originalSnapshot.subjectiveAnswers?.whoShouldAvoid),
                  },
                  {
                    label: "Conseil (original)",
                    value: getText(iv.originalSnapshot.subjectiveAnswers?.advice),
                  },
                ].filter(
                  (item): item is { label: string; value: string } =>
                    item.value !== null,
                )
              : [];

            return (
              <article key={iv.id} className="ui-card p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">
                        {specialtyName}
                      </h2>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[iv.approvalStatus]}`}
                      >
                        {STATUS_LABELS[iv.approvalStatus]}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${consent.className}`}
                      >
                        {consent.label}
                      </span>
                      {overallRating && (
                        <span className="ui-chip font-mono tabular-nums">
                          {overallRating} / 5
                        </span>
                      )}
                      {iv.originalSnapshot && (
                        <span className="inline-flex items-center rounded-full border ui-status-info px-2.5 py-0.5 text-xs font-semibold">
                          Normalisé
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                      <span>{getRoleLabel(r.role)}</span>
                      {r.hospital && (
                        <span className="font-medium text-foreground">
                          {r.hospital}
                        </span>
                      )}
                      {r.wilaya && <span>{r.wilaya}</span>}
                      {r.year && (
                        <span className="font-mono text-xs">
                          (Interne : {r.year})
                        </span>
                      )}
                      {r.residentName && (
                        <span className="font-medium text-accent">
                          Crédit : {r.residentName}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        if (isEditing) {
                          setEditingId(null);
                          setEditDraft(null);
                        } else {
                          setEditingId(iv.id);
                          setEditDraft(createEditDraft(iv));
                        }
                      }}
                      className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs"
                    >
                      {isEditing ? "Fermer" : "Éditer"}
                    </button>
                    {iv.approvalStatus !== "approved" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(iv.id, "approved")}
                        className="ui-button ui-button-accent min-h-9 px-4 py-1.5 text-xs"
                      >
                        {isBusy ? "…" : "Valider"}
                      </button>
                    )}
                    {iv.approvalStatus !== "rejected" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(iv.id, "rejected")}
                        className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs text-[var(--status-danger-fg)]"
                      >
                        Rejeter
                      </button>
                    )}
                    {iv.approvalStatus !== "pending-review" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleStatusChange(iv.id, "pending-review")
                        }
                        className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs"
                      >
                        En attente
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(iv.id)}
                      className="ui-button ui-button-ghost min-h-9 px-3 py-1.5 text-xs text-[var(--status-danger-fg)]"
                    >
                      Supprimer
                    </button>
                  </div>
                </div>

                {isEditing && editDraft && (
                  <div className="mt-4 space-y-3 border-t border-border pt-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Hôpital / CHU
                        </span>
                        <input
                          type="text"
                          value={editDraft.hospital}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              hospital: e.target.value,
                            })
                          }
                          className="ui-input h-10 text-sm"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Wilaya
                        </span>
                        <input
                          type="text"
                          value={editDraft.wilaya}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              wilaya: e.target.value,
                            })
                          }
                          className="ui-input h-10 text-sm"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-muted">
                        Journée type
                      </span>
                      <textarea
                        rows={2}
                        value={editDraft.typicalDay}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            typicalDay: e.target.value,
                          })
                        }
                        className="ui-textarea text-sm"
                      />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Points forts
                        </span>
                        <textarea
                          rows={3}
                          value={editDraft.pros}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, pros: e.target.value })
                          }
                          className="ui-textarea text-sm"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Points faibles
                        </span>
                        <textarea
                          rows={3}
                          value={editDraft.cons}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, cons: e.target.value })
                          }
                          className="ui-textarea text-sm"
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Profil à éviter
                        </span>
                        <textarea
                          rows={2}
                          value={editDraft.whoShouldAvoid}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              whoShouldAvoid: e.target.value,
                            })
                          }
                          className="ui-textarea text-sm"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-medium text-muted">
                          Conseil
                        </span>
                        <textarea
                          rows={2}
                          value={editDraft.advice}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              advice: e.target.value,
                            })
                          }
                          className="ui-textarea text-sm"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveEdit(iv, false)}
                        className="ui-button ui-button-secondary min-h-9 px-4 py-1.5 text-xs"
                      >
                        Enregistrer
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveEdit(iv, true)}
                        className="ui-button ui-button-accent min-h-9 px-4 py-1.5 text-xs"
                      >
                        Enregistrer &amp; Valider
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="ui-button ui-button-ghost min-h-9 px-3 py-1.5 text-xs"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                )}

                <details className="mt-4 border-t border-border pt-3">
                  <summary className="cursor-pointer py-1 text-sm font-medium text-muted hover:text-foreground">
                    Voir le détail (textes &amp; 12 notes)
                  </summary>
                  <div className="mt-4 space-y-5">
                    {writtenSections.length > 0 && (
                      <dl className="grid gap-4 sm:grid-cols-2">
                        {writtenSections.map((section) => (
                          <div key={section.label}>
                            <dt className="text-xs font-semibold text-muted">
                              {section.label}
                            </dt>
                            <dd className="mt-1 whitespace-pre-line text-sm text-foreground">
                              {section.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-4 sm:grid-cols-3 lg:grid-cols-4">
                      {CANONICAL_ATTRIBUTES.map((attr) => (
                        <div
                          key={attr.id}
                          className="flex items-center justify-between gap-2 border-b border-border/60 py-1.5 text-xs"
                        >
                          <span className="truncate text-muted">
                            {attr.name}
                          </span>
                          <span className="shrink-0 font-mono font-semibold tabular-nums text-foreground">
                            {iv.normalizedScores?.[attr.id] ?? "—"}/5
                          </span>
                        </div>
                      ))}
                    </div>

                    {originalSections.length > 0 && (
                      <details className="border-t border-border pt-3">
                        <summary className="cursor-pointer text-xs font-semibold text-muted hover:text-foreground">
                          Voir le texte original
                        </summary>
                        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                          {originalSections.map((section) => (
                            <div key={section.label}>
                              <dt className="text-[11px] font-semibold text-muted">
                                {section.label}
                              </dt>
                              <dd className="mt-1 whitespace-pre-line text-xs text-muted">
                                {section.value}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </details>
                    )}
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
