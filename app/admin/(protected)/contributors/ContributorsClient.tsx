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
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
          Remerciements
        </h1>
        <p className="mt-1 text-sm text-muted">
          Ajoutez les personnes qui partagent l&apos;enquête. Elles apparaissent
          sur{" "}
          <span className="font-mono text-xs text-foreground">
            /about#remerciements
          </span>
          .
        </p>
      </header>

      {error && (
        <div role="alert" className="ui-error-state p-3.5 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="ui-card grid gap-4 p-5 sm:grid-cols-2"
      >
        <label className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Nom ou pseudo *
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex : Dr Amine B."
            className="ui-input h-10 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Rôle / spécialité
          </span>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Ex : Résident en radiologie"
            className="ui-input h-10 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Pseudo / handle
          </span>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Ex : @dr_amine"
            className="ui-input h-10 text-sm"
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium text-foreground">
            Lien profil (optionnel)
          </span>
          <input
            type="url"
            value={profileUrl}
            onChange={(e) => setProfileUrl(e.target.value)}
            placeholder="https://instagram.com/..."
            className="ui-input h-10 text-sm"
          />
        </label>

        <label className="space-y-1.5 sm:col-span-2 sm:max-w-xs">
          <span className="text-sm font-medium text-foreground">
            Type de contribution
          </span>
          <select
            value={contributionType}
            onChange={(e) =>
              setContributionType(e.target.value as ContributorType)
            }
            className="ui-select h-10 text-sm"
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
            className="ui-button ui-button-primary min-h-10 px-5 text-xs"
          >
            {busy ? "Enregistrement…" : "Ajouter aux remerciements"}
          </button>
        </div>
      </form>

      {contributors.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">
            Aucun contributeur ajouté pour l&apos;instant.
          </p>
        </div>
      ) : (
        <div className="ui-card divide-y divide-border overflow-hidden">
          {contributors.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-foreground">{item.name}</h2>
                  <span className="ui-chip">
                    {TYPE_LABELS[item.contributionType] ?? "Contributeur"}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      item.active ? "ui-status-success" : "ui-status-neutral"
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
                  className="ui-button ui-button-secondary min-h-9 px-3 py-1.5 text-xs"
                >
                  {item.active ? "Masquer" : "Afficher"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(item)}
                  className="ui-button ui-button-ghost min-h-9 px-3 py-1.5 text-xs text-[var(--status-danger-fg)]"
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
