"use client";

import {
  browserLocalPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { firebaseClientAuth } from "@/lib/firebase/client";
import { ArrowLeftIcon, BrandMarkIcon } from "@/src/components/ui/Icons";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/session");
        const session: { authenticated?: boolean } = await response.json();

        if (active && response.ok && session.authenticated) {
          router.replace("/admin");
          router.refresh();
        }
      } catch {
        if (active) {
          setErrorMessage("Impossible de vérifier la session administrateur.");
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await setPersistence(firebaseClientAuth, browserLocalPersistence);
      const credential = await signInWithEmailAndPassword(
        firebaseClientAuth,
        email,
        password,
      );
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      if (!response.ok) {
        await signOut(firebaseClientAuth);
        const result: { error?: string } = await response.json();
        setErrorMessage(result.error ?? "Session invalide.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Connexion impossible.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-12">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-foreground"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Retour au site</span>
        </Link>
      </div>

      <section className="ui-card-elevated w-full p-7 sm:p-9">
        <div className="flex items-center gap-2.5 text-foreground">
          <BrandMarkIcon className="h-7 w-7 text-accent" />
          <span className="text-sm font-semibold tracking-[-0.015em]">
            MedMatch Admin
          </span>
        </div>

        <h1 className="font-display mt-5 text-3xl font-normal tracking-[-0.025em] text-foreground">
          Connexion administration
        </h1>
        <p className="mt-2 text-sm text-muted">
          Connectez-vous pour gérer les avis, les spécialités et les réglages.
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Adresse e-mail
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="ui-input min-h-11"
              autoComplete="email"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-foreground">
              Mot de passe
            </span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="ui-input min-h-11"
              autoComplete="current-password"
              required
            />
          </label>

          {errorMessage ? (
            <div role="alert" className="ui-error-state p-3 text-sm">
              {errorMessage}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="ui-button ui-button-primary mt-2 min-h-11 w-full justify-center"
          >
            {isSubmitting ? "Connexion…" : "Se connecter"}
          </button>
        </form>
      </section>
    </main>
  );
}
