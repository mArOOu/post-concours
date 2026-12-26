"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PlusIcon, SearchIcon } from "@/src/components/ui/Icons";
import { getSpecialtyCategoryLabel } from "@/src/utils/specialtyLabels";
import { SpecialtyForm } from "./SpecialtyForm";
import { deleteSpecialtyAction } from "./specialtiesActions";

interface SpecialtiesClientProps {
  specialties: readonly {
    id: string;
    name: string;
    slug: string;
    category: string;
    active: boolean;
    shortSummary?: string;
    createdAt?: Date;
    updatedAt?: Date;
  }[];
}

export function SpecialtiesClient({ specialties }: SpecialtiesClientProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const filtered = specialties.filter((sp) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      sp.name.toLowerCase().includes(q) ||
      sp.slug.toLowerCase().includes(q) ||
      sp.category.toLowerCase().includes(q)
    );
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setError(null);
      await deleteSpecialtyAction(deleteId);
      setDeleteId(null);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Suppression impossible.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
            Spécialités
          </h1>
          <p className="mt-1 text-sm text-muted">
            Gérer les {specialties.length} spécialités du résidanat algérien.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(undefined);
            setFormOpen(true);
          }}
          className="ui-button ui-button-primary min-h-10 shrink-0 px-4 text-xs"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Nouvelle spécialité</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="ui-error-state p-3.5 text-sm">
          {error}
        </div>
      )}

      <div className="relative max-w-sm">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filtrer par nom ou slug…"
          className="ui-input h-10 pl-9 text-sm"
        />
      </div>

      {formOpen && (
        <div className="ui-card p-5">
          <SpecialtyForm
            specialtyId={editingId}
            onSaved={() => {
              setFormOpen(false);
              setEditingId(undefined);
              router.refresh();
            }}
            onCancel={() => {
              setFormOpen(false);
              setEditingId(undefined);
            }}
          />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">Aucune spécialité trouvée.</p>
        </div>
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Spécialité</th>
                  <th>Slug</th>
                  <th>Catégorie</th>
                  <th>Statut</th>
                  <th>Résumé</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sp) => (
                  <tr key={sp.id}>
                    <td className="font-medium text-foreground">
                      <span className="block max-w-[210px] truncate">
                        {sp.name}
                      </span>
                    </td>
                    <td className="font-mono text-xs text-muted">{sp.slug}</td>
                    <td>
                      <span className="ui-chip">
                        {getSpecialtyCategoryLabel(sp.category)}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          sp.active === false
                            ? "ui-status-danger"
                            : "ui-status-success"
                        }`}
                      >
                        {sp.active === false ? "Inactif" : "Actif"}
                      </span>
                    </td>
                    <td className="max-w-[220px] truncate text-muted">
                      {sp.shortSummary ?? "—"}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(sp.id);
                            setFormOpen(true);
                          }}
                          className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                        >
                          Éditer
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(sp.id)}
                          className="ui-button ui-button-ghost min-h-8 px-3 py-1 text-xs text-[var(--status-danger-fg)]"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Supprimer cette spécialité ?
            </h2>
            <p className="mt-2 text-sm text-muted">
              Cette action est irréversible.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="ui-button ui-button-primary min-h-10 text-xs"
              >
                Supprimer
              </button>
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="ui-button ui-button-secondary min-h-10 text-xs"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
