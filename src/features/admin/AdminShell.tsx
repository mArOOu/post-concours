"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "firebase/auth";
import { firebaseClientAuth } from "@/lib/firebase/client";
import {
  BarChartIcon,
  BrandMarkIcon,
  ClipboardCheckIcon,
  CloseIcon,
  DashboardIcon,
  ExternalLinkIcon,
  GridIcon,
  HelpCircleIcon,
  MenuIcon,
  MessageSquareIcon,
  SettingsIcon,
  SignOutIcon,
  SlidersIcon,
  TagIcon,
  UsersIcon,
} from "@/src/components/ui/Icons";

const navGroups = [
  {
    title: "Vue d'ensemble",
    items: [
      { label: "Tableau de bord", href: "/admin", Icon: DashboardIcon, exact: true },
      { label: "Analytique", href: "/admin/analytics", Icon: BarChartIcon, exact: false },
    ],
  },
  {
    title: "Contenu & terrain",
    items: [
      { label: "Avis terrain", href: "/admin/resident-interviews", Icon: MessageSquareIcon, exact: false },
      { label: "Spécialités", href: "/admin/specialties", Icon: GridIcon, exact: false },
      { label: "Profils 12D", href: "/admin/specialty-profiles", Icon: SlidersIcon, exact: false },
      { label: "Questions", href: "/admin/questions", Icon: ClipboardCheckIcon, exact: false },
      { label: "Critères", href: "/admin/traits", Icon: TagIcon, exact: false },
    ],
  },
  {
    title: "Communauté & config",
    items: [
      { label: "Remerciements", href: "/admin/contributors", Icon: UsersIcon, exact: false },
      { label: "FAQ", href: "/admin/faq", Icon: HelpCircleIcon, exact: false },
      { label: "Réglages", href: "/admin/settings", Icon: SettingsIcon, exact: false },
    ],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

function isNavActive(pathname: string, href: string, exact: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export default function AdminShell({
  children,
  adminEmail,
}: {
  children: ReactNode;
  adminEmail?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const currentTitle =
    allNavItems.find((item) => isNavActive(pathname, item.href, item.exact))
      ?.label ?? "Administration";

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
        error instanceof Error ? error.message : "Déconnexion impossible.",
      );
      return;
    }

    if (requestFailed) {
      setSignOutError(
        requestError instanceof Error
          ? requestError.message
          : "Impossible de fermer la session.",
      );
      return;
    }

    if (!response?.ok) {
      setSignOutError("Impossible de fermer la session.");
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <Link
          href="/admin"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 text-sm font-semibold tracking-[-0.015em] text-foreground"
        >
          <BrandMarkIcon className="h-6 w-6 text-accent" />
          <span>MedMatch Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Fermer le menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-foreground lg:hidden"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Navigation administration">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold text-muted-foreground">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ label, href, Icon, exact }) => {
                const active = isNavActive(pathname, href, exact);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-accent/12 text-accent"
                        : "text-muted hover:bg-surface hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          <span>Voir le site public</span>
          <ExternalLinkIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        <aside className="hidden border-r border-border bg-surface-subtle lg:sticky lg:top-0 lg:block lg:h-screen">
          {sidebarContent}
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-border bg-surface-subtle shadow-lg">
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Ouvrir le menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-foreground hover:bg-surface-subtle lg:hidden"
                >
                  <MenuIcon className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-foreground">
                  {currentTitle}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {adminEmail ? (
                  <span className="hidden max-w-[200px] truncate rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs text-muted sm:inline-block">
                    {adminEmail}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="ui-button ui-button-secondary min-h-9 px-3.5 py-1.5 text-xs"
                >
                  <SignOutIcon className="h-3.5 w-3.5" />
                  <span>Déconnexion</span>
                </button>
              </div>
            </div>
            {signOutError ? (
              <p role="alert" className="mt-2 text-xs text-[var(--status-danger-fg)]">
                {signOutError}
              </p>
            ) : null}
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
