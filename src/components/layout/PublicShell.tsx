"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  BrandMarkIcon,
  ClipboardCheckIcon,
  CompareIcon,
  GridIcon,
  HomeIcon,
} from "@/src/components/ui/Icons";

const desktopLinks = [
  { label: "Accueil", href: "/" },
  { label: "Spécialités", href: "/specialties" },
  { label: "Comparer", href: "/compare" },
  { label: "À propos", href: "/about" },
];

const mobileLinks = [
  { label: "Accueil", href: "/", Icon: HomeIcon },
  { label: "Test", href: "/questionnaire", Icon: ClipboardCheckIcon },
  { label: "Spécialités", href: "/specialties", Icon: GridIcon },
  { label: "Comparer", href: "/compare", Icon: CompareIcon },
];

function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === href : pathname.startsWith(href);
}

export default function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em] text-foreground sm:text-base"
          >
            <BrandMarkIcon className="h-7 w-7 text-accent" />
            <span>MedMatch Algeria</span>
          </Link>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navigation principale"
          >
            {desktopLinks.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-accent/10 text-accent"
                      : "text-muted hover:bg-surface-subtle hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/questionnaire"
            className="ui-button ui-button-primary min-h-10 shrink-0 px-4 py-2 text-sm sm:min-h-11 sm:px-5"
          >
            Faire le test
          </Link>
        </div>
      </header>

      <div className="flex-1 pb-24 md:pb-12">
        {children}
        <footer className="mx-auto mt-16 w-full max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-4 border-t border-border py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-foreground">
              <BrandMarkIcon className="h-5 w-5 text-accent" />
              <span className="font-semibold tracking-[-0.015em]">
                MedMatch Algeria
              </span>
            </div>
            <nav
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
              aria-label="Pied de page"
            >
              <Link href="/specialties" className="hover:text-foreground">
                Spécialités
              </Link>
              <Link href="/compare" className="hover:text-foreground">
                Comparer
              </Link>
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
          </div>
        </footer>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
        aria-label="Navigation mobile"
      >
        {mobileLinks.map(({ label, href, Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-medium transition-colors ${
                active ? "text-accent" : "text-muted"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? "bg-accent/12" : ""
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
