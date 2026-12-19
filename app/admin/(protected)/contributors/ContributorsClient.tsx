"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { ContributorType } from "@/src/services/firestore/contributors";
import {
  createContributorAction,
  deleteContributorAction,
  updateContributorAction,
} from "./contributorsActions";

interface ContributorItem {
  id: string;
  name: string;
  role?: string;
  handle?: string;
  profileUrl?: string;
  contributionType: ContributorType;
  active: boolean;
}

const TYPE_LABELS: Record<ContributorType, string> = {
  "story-share": "Partage en story",
  "community-relay": "Relais communauté",
  testimonial: "Témoignage",
};

export default function ContributorsClient({
  contributors,
}: {
  contributors: ContributorItem[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [handle, setHandle] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [contributionType, setContributionType] =
    useState<ContributorType>("story-share");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await createContributorAction({
        name,
        role,
        handle,
        profileUrl,
        contributionType,
        active: true,
      });
      setName("");
      setRole("");
      setHandle("");
      setProfileUrl("");
      setContributionType("story-share");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible d'ajouter ce membre.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(item: ContributorItem) {
    setError(null);
    setBusy(true);
    try {
      await updateContributorAction(item.id, { active: !item.active });
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de modifier le statut.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(item: ContributorItem) {
    if (!confirm(`Supprimer ${item.name} des remerciements ?`)) return;
    setError(null);
    setBusy(true);
    try {
      await deleteContributorAction(item.id);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de supprimer ce membre.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          Remerciements communauté
        </h1>
        <p className="mt-1 text-sm text-muted">
          Ajoutez les personnes qui partagent l&apos;enquête en story ou dans
          les groupes. Elles apparaissent sur la page{" "}
          <span className="font-medium text-foreground">
            /about#remerciements
          </span>
          .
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

      <form
        onSubmit={handleSubmit}
        className="ui-card grid gap-4 p-5 sm:grid-cols-2"
      >
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Nom ou pseudo *</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Dr Amine B."
            className="ui-input h-11 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium">Rôle / spécialité</span>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Ex : Résident en radiologie"
            className="ui-input h-11 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium">Pseudo / handle</span>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Ex : @dr_amine"
            className="ui-input h-11 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium">Lien profil (optionnel)</span>
          <input
            type="url"
            value={profileUrl}
            onChange={(e) => setProfileUrl(e.target.value)}
            placeholder="https://instagram.com/..."
            className="ui-input h-11 text-sm"
          />
        </label>

        <label className="space-y-1.5 sm:col-span-2 sm:max-w-xs">
          <span className="text-sm font-medium">Type de contribution</span>
          <select
            value={contributionType}
            onChange={(e) =>
              setContributionType(e.target.value as ContributorType)
            }
            className="ui-select h-11 text-sm"
          >
            <option value="story-share">Partage en story</option>
            <option value="community-relay">Relais communauté</option>
            <option value="testimonial">Témoignage</option>
          </select>
        </label>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="ui-button ui-button-primary min-h-11 disabled:opacity-50"
          >
            {busy ? "Enregistrement..." : "Ajouter aux remerciements"}
          </button>
        </div>
      </form>

      {contributors.length === 0 ? (
        <div className="ui-empty-state">
          <p className="text-sm text-muted">
            Aucun contributeur ajouté pour l&apos;instant.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {contributors.map((item) => (
            <article
              key={item.id}
              className="ui-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{item.name}</h2>
                  <span className="ui-chip">
                    {TYPE_LABELS[item.contributionType] ?? "Contributeur"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      item.active
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.active ? "Visible" : "Masqué"}
                  </span>
                </div>
                <p className="text-sm text-muted">
                  {[item.role, item.handle].filter(Boolean).join(" · ") || "—"}
                </p>
                {item.profileUrl && (
                  <a
                    href={item.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block truncate text-xs text-accent hover:underline"
                  >
                    {item.profileUrl}
                  </a>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void toggleActive(item)}
                  className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  {item.active ? "Masquer" : "Afficher"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(item)}
                  className="ui-button ui-button-ghost min-h-9 px-3 py-1.5 text-xs text-red-600 disabled:opacity-50"
                >
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
