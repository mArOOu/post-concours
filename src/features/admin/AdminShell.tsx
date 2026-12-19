"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "firebase/auth";
import { firebaseClientAuth } from "@/lib/firebase/client";

const navigation = [
  { label: "Dashboard", href: "/admin" },
  { label: "Specialties", href: "/admin/specialties" },
  { label: "Questions", href: "/admin/questions" },
  { label: "Traits", href: "/admin/traits" },
  { label: "Specialty Profiles", href: "/admin/specialty-profiles" },
  { label: "Resident Interviews", href: "/admin/resident-interviews" },
  { label: "Remerciements", href: "/admin/contributors" },
  { label: "FAQ", href: "/admin/faq" },
  { label: "Settings", href: "/admin/settings" },
  { label: "Analytics", href: "/admin/analytics" },
];

export default function AdminShell({
  children,
  adminEmail,
}: {
  children: ReactNode;
  adminEmail?: string | null;
}) {
  const router = useRouter();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSignOutError(null);
    let response: Response | undefined;
    let requestFailed = false;
    let requestError: unknown;

    try {
      response = await fetch("/api/auth/session", { method: "DELETE" });
    } catch (error) {
      requestFailed = true;
      requestError = error;
    }

    try {
      await signOut(firebaseClientAuth);
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out.",
      );
      return;
    }

    if (requestFailed) {
      setSignOutError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to end the admin session.",
      );
      return;
    }

    if (!response?.ok) {
      setSignOutError("Unable to end the admin session.");
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
        <aside className="border-b border-border bg-black/2 px-6 py-8 lg:border-b-0 lg:border-r lg:px-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
              Admin
            </p>
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">
              Residency workspace
            </h1>
            <p className="text-sm leading-6 text-muted">
              Editorial content, question banks, interview research, and scoring
              data.
            </p>
          </div>

          <nav className="mt-8 space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-2xl border border-transparent px-4 py-3 text-sm font-medium text-muted transition-colors hover:border-border hover:bg-white/70 hover:text-foreground">
                <span>{item.label}</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="border-b border-border px-6 py-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Firestore-backed admin shell with a service-first repository
                pattern.
              </p>
              <div className="flex items-center gap-3">
                {adminEmail ? (
                  <span className="text-sm text-muted">{adminEmail}</span>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="ui-button ui-button-secondary">
                  Sign out
                </button>
              </div>
            </div>
            {signOutError ? (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {signOutError}
              </p>
            ) : null}
          </header>

          <main className="flex-1 px-6 py-6 sm:px-8 lg:px-10 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
