"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon } from "@/src/components/ui/Icons";
import {
  createAttributeDefinitionAction,
  createScoringModelAction,
  deleteAttributeDefinitionAction,
  deleteScoringModelAction,
  updateAttributeDefinitionAction,
  updateScoringModelAction,
} from "./settingsActions";

type AttributeDefinitionRecord = {
  id: string;
  name: string;
  description?: string;
  scaleMin?: number;
  scaleMax?: number;
  category?: string;
  active?: boolean;
  weight?: number;
  trait?: string;
  createdAt?: Date;
  updatedAt?: Date;
};

type ScoringModelRecord = {
  id: string;
  name: string;
  version?: string;
  description?: string;
  weights?: Record<string, number>;
  active?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

interface SettingsClientProps {
  attrs: AttributeDefinitionRecord[];
  models: ScoringModelRecord[];
}

const DEFAULT_WEIGHTS = {
  lifestyle: 0.2,
  stress: 0.15,
  procedures: 0.2,
  patientContact: 0.15,
  intellectual: 0.15,
  income: 0.15,
};

export function SettingsClient({ attrs, models }: SettingsClientProps) {
  const [activeTab, setActiveTab] = useState<"attributes" | "scoring">(
    "attributes",
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
          Réglages
        </h1>
        <p className="mt-1 text-sm text-muted">
          Gérer les définitions de dimensions et les modèles de pondération.
        </p>
      </header>

      <div className="inline-flex rounded-full border border-border bg-surface-subtle p-1">
        <button
          type="button"
          onClick={() => setActiveTab("attributes")}
          className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "attributes"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted hover:text-foreground"
          }`}
        >
          Dimensions ({attrs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("scoring")}
          className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "scoring"
              ? "bg-surface text-foreground shadow-xs"
              : "text-muted hover:text-foreground"
          }`}
        >
          Modèles de scoring ({models.length})
        </button>
      </div>

      {activeTab === "attributes" && (
        <AttributeDefinitionsSection
          attrs={attrs}
          onDelete={deleteAttributeDefinitionAction}
        />
      )}
      {activeTab === "scoring" && (
        <ScoringModelsSection
          models={models}
          onDelete={deleteScoringModelAction}
        />
      )}
    </div>
  );
}

function AttributeDefinitionsSection({
  attrs,
  onDelete,
}: {
  attrs: AttributeDefinitionRecord[];
  onDelete: (id: string) => Promise<void>;
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<
    AttributeDefinitionRecord | undefined
  >();
  const [deleteConfirm, setDeleteConfirm] =
    useState<AttributeDefinitionRecord | null>(null);
  const [form, setForm] = useState<Partial<AttributeDefinitionRecord>>({
    id: "",
    name: "",
    description: "",
    scaleMin: 1,
    scaleMax: 5,
    category: "",
    active: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      id: "",
      name: "",
      description: "",
      scaleMin: 1,
      scaleMax: 5,
      category: "",
      active: true,
    });
    setEditing(undefined);
  };
  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };
  const openEdit = (a: AttributeDefinitionRecord) => {
    setEditing(a);
    setForm({
      id: a.id,
      name: a.name,
      description: a.description,
      scaleMin: a.scaleMin,
      scaleMax: a.scaleMax,
      category: a.category,
      active: a.active,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        ...form,
        scaleMin: form.scaleMin ?? 1,
        scaleMax: form.scaleMax ?? 5,
      };
      if (editing?.id) {
        await updateAttributeDefinitionAction(editing.id, payload);
      } else {
        await createAttributeDefinitionAction({
          id: form.id || crypto.randomUUID().slice(0, 8),
          name: form.name ?? "",
          description: form.description ?? "",
          scaleMin: form.scaleMin ?? 1,
          scaleMax: form.scaleMax ?? 5,
          category: form.category ?? "",
          active: form.active !== false,
        });
      }
      setFormOpen(false);
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      setError(null);
      await onDelete(deleteConfirm.id);
      setDeleteConfirm(null);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Suppression impossible.",
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Les 12 dimensions canoniques alimentent le test et le comparateur.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="ui-button ui-button-primary min-h-10 px-4 text-xs"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Nouvelle dimension</span>
        </button>
      </div>

      {attrs.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">Aucune dimension définie.</p>
        </div>
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nom</th>
                  <th>Description</th>
                  <th className="text-center">Échelle</th>
                  <th>Catégorie</th>
                  <th className="text-center">Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {attrs.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono text-xs text-muted">{a.id}</td>
                    <td className="font-medium text-foreground">{a.name}</td>
                    <td className="max-w-[260px] truncate text-muted">
                      {a.description}
                    </td>
                    <td className="text-center font-mono text-xs tabular-nums">
                      {a.scaleMin}–{a.scaleMax}
                    </td>
                    <td className="text-muted">{a.category}</td>
                    <td className="text-center">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          a.active === false
                            ? "ui-status-danger"
                            : "ui-status-success"
                        }`}
                      >
                        {a.active === false ? "Inactif" : "Actif"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(a)}
                          className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                        >
                          Éditer
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(a)}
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

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                {editing ? "Modifier la dimension" : "Nouvelle dimension"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div role="alert" className="ui-error-state p-3 text-sm">
                  {error}
                </div>
              )}
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">
                  ID (unique)
                </span>
                <input
                  type="text"
                  value={form.id ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, id: e.target.value }))
                  }
                  required
                  className="ui-input font-mono text-sm"
                  placeholder="lifestyle"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">Nom</span>
                <input
                  type="text"
                  value={form.name ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                  className="ui-input text-sm"
                  placeholder="Équilibre de vie"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">
                  Description
                </span>
                <textarea
                  value={form.description ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  required
                  rows={2}
                  className="ui-textarea text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-foreground">
                    Échelle min
                  </span>
                  <input
                    type="number"
                    value={form.scaleMin ?? 1}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        scaleMin: parseInt(e.target.value, 10) || 1,
                      }))
                    }
                    className="ui-input text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-foreground">
                    Échelle max
                  </span>
                  <input
                    type="number"
                    value={form.scaleMax ?? 5}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        scaleMax: parseInt(e.target.value, 10) || 5,
                      }))
                    }
                    className="ui-input text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">
                  Catégorie
                </span>
                <input
                  type="text"
                  value={form.category ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="ui-input text-sm"
                />
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, active: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>Actif</span>
              </label>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="ui-button ui-button-primary min-h-10 text-xs"
                >
                  {saving
                    ? "Enregistrement…"
                    : editing
                      ? "Mettre à jour"
                      : "Créer"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    resetForm();
                  }}
                  className="ui-button ui-button-secondary min-h-10 text-xs"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Supprimer cette dimension ?
            </h2>
            <p className="mt-2 text-sm text-muted">
              « {deleteConfirm.name} » sera définitivement supprimée.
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
                onClick={() => setDeleteConfirm(null)}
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

function ScoringModelsSection({
  models,
  onDelete,
}: {
  models: ScoringModelRecord[];
  onDelete: (id: string) => Promise<void>;
}) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScoringModelRecord | undefined>();
  const [deleteConfirm, setDeleteConfirm] =
    useState<ScoringModelRecord | null>(null);
  const [form, setForm] = useState<Partial<ScoringModelRecord>>({
    id: "",
    name: "",
    version: "1.0.0",
    description: "",
    weights: { ...DEFAULT_WEIGHTS },
    active: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setForm({
      id: "",
      name: "",
      version: "1.0.0",
      description: "",
      weights: { ...DEFAULT_WEIGHTS },
      active: true,
    });
    setEditing(undefined);
  };
  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };
  const openEdit = (m: ScoringModelRecord) => {
    setEditing(m);
    setForm({
      id: m.id,
      name: m.name,
      version: m.version,
      description: m.description ?? "",
      weights: { ...m.weights },
      active: m.active,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = { ...form, weights: form.weights ?? { ...DEFAULT_WEIGHTS } };
      if (editing?.id) {
        await updateScoringModelAction(editing.id, payload);
      } else {
        await createScoringModelAction({
          id: form.id || crypto.randomUUID().slice(0, 8),
          name: form.name ?? "",
          version: form.version ?? "1.0.0",
          description: form.description ?? undefined,
          weights: form.weights ?? { ...DEFAULT_WEIGHTS },
          active: form.active !== false,
        });
      }
      setFormOpen(false);
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      setError(null);
      await onDelete(deleteConfirm.id);
      setDeleteConfirm(null);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Suppression impossible.",
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Les modèles de scoring définissent le poids de chaque dimension dans
          le calcul des affinités.
        </p>
        <button
          type="button"
          onClick={openCreate}
          className="ui-button ui-button-primary min-h-10 px-4 text-xs"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Nouveau modèle</span>
        </button>
      </div>

      {models.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">Aucun modèle de scoring.</p>
        </div>
      ) : (
        <div className="ui-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nom</th>
                  <th className="text-center">Version</th>
                  <th>Poids</th>
                  <th className="text-center">Statut</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {models.map((m) => (
                  <tr key={m.id}>
                    <td className="font-mono text-xs text-muted">{m.id}</td>
                    <td className="font-medium text-foreground">{m.name}</td>
                    <td className="text-center font-mono text-xs text-muted">
                      {m.version}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {Object.entries(m.weights ?? {}).map(([k, v]) => (
                          <span key={k} className="ui-chip font-mono tabular-nums">
                            {k}: {v}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="text-center">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          m.active === false
                            ? "ui-status-danger"
                            : "ui-status-success"
                        }`}
                      >
                        {m.active === false ? "Inactif" : "Actif"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                        >
                          Éditer
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(m)}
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

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                {editing ? "Modifier le modèle" : "Nouveau modèle de scoring"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div role="alert" className="ui-error-state p-3 text-sm">
                  {error}
                </div>
              )}
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">
                  ID (unique)
                </span>
                <input
                  type="text"
                  value={form.id ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, id: e.target.value }))
                  }
                  required
                  className="ui-input font-mono text-sm"
                  placeholder="baseline-v1"
                />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-foreground">
                    Nom
                  </span>
                  <input
                    type="text"
                    value={form.name ?? ""}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, name: e.target.value }))
                    }
                    required
                    className="ui-input text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-foreground">
                    Version
                  </span>
                  <input
                    type="text"
                    value={form.version ?? "1.0.0"}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, version: e.target.value }))
                    }
                    className="ui-input text-sm"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-sm font-medium text-foreground">
                  Description
                </span>
                <textarea
                  value={form.description ?? ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  rows={2}
                  className="ui-textarea text-sm"
                />
              </label>
              <div>
                <p className="mb-2 text-sm font-medium text-foreground">
                  Poids des dimensions
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(form.weights ?? {}).map(([key, val]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-2 text-xs text-muted"
                    >
                      <span className="truncate font-mono">{key}</span>
                      <input
                        type="number"
                        step={0.05}
                        min={0}
                        max={1}
                        value={val}
                        onChange={(e) => {
                          const w = { ...(form.weights ?? {}) };
                          w[key] = parseFloat(e.target.value) || 0;
                          setForm((p) => ({ ...p, weights: w }));
                        }}
                        className="ui-input w-20 py-1.5 font-mono text-xs tabular-nums"
                      />
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.active !== false}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, active: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span>Actif</span>
              </label>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="ui-button ui-button-primary min-h-10 text-xs"
                >
                  {saving
                    ? "Enregistrement…"
                    : editing
                      ? "Mettre à jour"
                      : "Créer"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    resetForm();
                  }}
                  className="ui-button ui-button-secondary min-h-10 text-xs"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Supprimer ce modèle ?
            </h2>
            <p className="mt-2 text-sm text-muted">
              « {deleteConfirm.name} » sera définitivement supprimé.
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
                onClick={() => setDeleteConfirm(null)}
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
