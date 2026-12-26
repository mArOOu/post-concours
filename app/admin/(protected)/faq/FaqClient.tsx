"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CloseIcon, PlusIcon, SearchIcon } from "@/src/components/ui/Icons";
import {
  createFaqAction,
  deleteFaqAction,
  updateFaqAction,
} from "./faqActions";

type FaqEntry = {
  id: string;
  question: string;
  answer: string;
  category: string;
  active: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export default function FaqClient({ faqs }: { faqs: FaqEntry[] }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "active" | "inactive">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqEntry | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    question: "",
    answer: "",
    category: "Général",
    active: true,
  });

  const handleSave = async () => {
    if (!form.question.trim() || !form.answer.trim()) return;
    setSaving(true);
    setError(null);
    try {
      if (editingFaq) {
        await updateFaqAction(editingFaq.id, {
          question: form.question,
          answer: form.answer,
          category: form.category,
          active: form.active,
        });
      } else {
        await createFaqAction({
          id: crypto.randomUUID(),
          question: form.question,
          answer: form.answer,
          category: form.category,
          active: form.active,
        });
      }
      setModalOpen(false);
      setEditingFaq(null);
      setForm({ question: "", answer: "", category: "Général", active: true });
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Enregistrement impossible.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette FAQ ?")) return;
    try {
      setError(null);
      await deleteFaqAction(id);
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Suppression impossible.",
      );
    }
  };

  const handleToggle = async (id: string, nextActive: boolean) => {
    try {
      setError(null);
      await updateFaqAction(id, { active: nextActive });
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Mise à jour impossible.",
      );
    }
  };

  const startEdit = (faq: FaqEntry) => {
    setEditingFaq(faq);
    setForm({
      question: faq.question,
      answer: faq.answer,
      category: faq.category,
      active: faq.active,
    });
    setModalOpen(true);
  };

  const filtered = faqs.filter((f) => {
    if (activeTab === "active" && !f.active) return false;
    if (activeTab === "inactive" && f.active) return false;
    if (
      search &&
      !f.question.toLowerCase().includes(search.toLowerCase()) &&
      !f.answer.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal tracking-[-0.025em] text-foreground">
            FAQ
          </h1>
          <p className="mt-1 text-sm text-muted">
            Gérez les questions fréquentes affichées sur le site public.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingFaq(null);
            setForm({
              question: "",
              answer: "",
              category: "Général",
              active: true,
            });
            setModalOpen(true);
          }}
          className="ui-button ui-button-primary min-h-10 shrink-0 px-4 text-xs"
        >
          <PlusIcon className="h-4 w-4" />
          <span>Nouvelle entrée</span>
        </button>
      </header>

      {error && (
        <div role="alert" className="ui-error-state p-3.5 text-sm">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-y border-border py-4">
        {(["all", "active", "inactive"] as const).map((t) => {
          const isActive = activeTab === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`ui-chip min-h-9 cursor-pointer ${
                isActive
                  ? "border-foreground bg-foreground text-background"
                  : "hover:border-accent hover:text-accent"
              }`}
            >
              {t === "all" ? "Toutes" : t === "active" ? "Actives" : "Inactives"}
            </button>
          );
        })}
        <div className="relative ml-auto w-full sm:w-64">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            className="ui-input h-10 pl-9 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ui-empty-state text-center">
          <p className="text-sm text-muted">
            Aucune FAQ. Créez la première.
          </p>
        </div>
      ) : (
        <div className="ui-card divide-y divide-border overflow-hidden">
          {filtered.map((f) => (
            <article
              key={f.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground">
                    {f.question}
                  </h2>
                  <span className="ui-chip">{f.category}</span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                      f.active ? "ui-status-success" : "ui-status-neutral"
                    }`}
                  >
                    {f.active ? "Actif" : "Inactif"}
                  </span>
                </div>
                <p className="line-clamp-2 text-sm text-muted">{f.answer}</p>
                <p className="text-xs text-muted">
                  {f.createdAt ? f.createdAt.toLocaleDateString("fr-FR") : "—"}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggle(f.id, !f.active)}
                  className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                >
                  {f.active ? "Désactiver" : "Activer"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(f)}
                  className="ui-button ui-button-secondary min-h-8 px-3 py-1 text-xs"
                >
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(f.id)}
                  className="ui-button ui-button-ghost min-h-8 px-3 py-1 text-xs text-[var(--status-danger-fg)]"
                >
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="ui-card-elevated w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {editingFaq ? "Modifier la FAQ" : "Nouvelle FAQ"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fermer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-subtle hover:text-foreground"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                placeholder="Question"
                className="ui-input text-sm"
              />
              <textarea
                value={form.answer}
                onChange={(e) => setForm({ ...form, answer: e.target.value })}
                placeholder="Réponse"
                className="ui-textarea min-h-[110px] text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="ui-select flex-1 text-sm"
                >
                  <option>Général</option>
                  <option>Recrutement</option>
                  <option>Concours</option>
                  <option>Formation</option>
                  <option>Autre</option>
                </select>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) =>
                      setForm({ ...form, active: e.target.checked })
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>Actif</span>
                </label>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="ui-button ui-button-secondary min-h-10 text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={saving || !form.question.trim() || !form.answer.trim()}
                className="ui-button ui-button-primary min-h-10 text-xs"
              >
                {saving
                  ? "Enregistrement…"
                  : editingFaq
                    ? "Enregistrer"
                    : "Créer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
