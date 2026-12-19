"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const desktopLinks = [
  { label: "Accueil", href: "/" },
  { label: "Spécialités", href: "/specialties" },
  { label: "Comparer", href: "/compare" },
  { label: "À propos", href: "/about" },
];

const mobileLinks = [
  { label: "Accueil", href: "/", mark: "⌂" },
  { label: "Test", href: "/questionnaire", mark: "✓" },
  { label: "Spécialités", href: "/specialties", mark: "✦" },
  { label: "Comparer", href: "/compare", mark: "⇄" },
];

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === href : pathname.startsWith(href);
}

export default function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="shrink-0 text-base font-bold tracking-tight sm:text-lg"
          >
            MedMatch Algeria
          </Link>

          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Navigation principale"
          >
            {desktopLinks.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm font-medium transition-colors ${
                    active ? "text-accent" : "text-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/questionnaire"
            className="ui-button ui-button-primary min-h-12 shrink-0 rounded-full px-4 py-2 text-sm sm:px-5"
          >
            Faire le test
          </Link>
        </div>
      </header>

      <div className="flex-1 pb-24 md:pb-12">
        {children}
        <footer className="mx-auto mt-8 w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col gap-3 border-t border-border py-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Pied de page">
              <Link href="/about" className="hover:text-foreground">
                À propos
              </Link>
              <Link href="/about#remerciements" className="hover:text-foreground">
                Remerciements
              </Link>
              <Link href="/privacy" className="hover:text-foreground">
                Confidentialité
              </Link>
            </nav>
            <span>© MedMatch Algeria</span>
          </div>
        </footer>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface-elevated/95 backdrop-blur-lg md:hidden"
        aria-label="Navigation mobile"
      >
        {mobileLinks.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-xs font-medium ${
                active ? "text-accent" : "text-muted"
              }`}
            >
              <span aria-hidden="true" className="text-base leading-5">
                {item.mark}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
