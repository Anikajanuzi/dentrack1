"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { LanguageSwitch, ThemeSwitch } from "@/components/shell/switches";
import { cn } from "@/lib/utils";
import { s, useSiteCopy } from "./ui";

export const SITE_LINKS = [
  { href: "/features", key: "features" },
  { href: "/how-it-works", key: "how" },
  { href: "/for-laboratories", key: "labs" },
  { href: "/for-technicians", key: "techs" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

/** Top navigation of the public website. Sign-in and sign-up go to the app's existing pages. */
export function SiteNav({ signedIn }: { signedIn: boolean }) {
  const c = useSiteCopy();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setOpen(false), [pathname]);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-surface/85 backdrop-blur-md">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift">
        {c.nav.skip}
      </a>
      <div className={cn(s.container, "flex h-16 max-w-[1360px] items-center justify-between gap-6")}>
        <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" aria-label={c.nav.home}>
          <BrandMark className="size-8" />
          <span className="font-display text-[17px] font-bold tracking-[0.12em] text-ink">DENTRACK</span>
        </Link>

        <nav aria-label="Main" className="hidden min-[1320px]:block">
          <ul className="flex items-center gap-1">
            {SITE_LINKS.map((l) => {
              const active = pathname === l.href;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "whitespace-nowrap rounded-full px-3 py-2 text-[14.5px] transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                      active ? "text-ink font-semibold" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {c.nav[l.key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 min-[1320px]:flex">
          <ThemeSwitch />
          <LanguageSwitch />
          {signedIn ? (
            <Link href="/dashboard" className={cn(s.btnPrimary, "!h-10 !text-[14.5px]")}>{c.nav.open}</Link>
          ) : (
            <>
              <Link href="/login" className="whitespace-nowrap rounded-full px-3 py-2 text-[14.5px] font-semibold text-ink hover:text-primary focus-visible:outline-2 focus-visible:outline-ring">{c.nav.login}</Link>
              <Link href="/signup" className={cn(s.btnPrimary, "!h-10 !text-[14.5px]")}>{c.nav.explore}</Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 min-[1320px]:hidden">
          <div className="hidden items-center gap-1.5 sm:flex">
            <ThemeSwitch />
            <LanguageSwitch />
          </div>
          <button
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink focus-visible:outline-2 focus-visible:outline-ring"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? c.nav.close : c.nav.menu}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div id="site-menu" className="border-t border-line/70 bg-surface min-[1320px]:hidden">
          <nav aria-label="Main" className={cn(s.container, "py-4")}>
            <div className="mb-2 flex items-center gap-2 sm:hidden">
              <ThemeSwitch />
              <LanguageSwitch />
            </div>
            <ul className="flex flex-col">
              {SITE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={pathname === l.href ? "page" : undefined}
                    className="block border-b border-line/60 py-3.5 text-[17px] text-ink"
                  >
                    {c.nav[l.key]}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-col gap-3 pb-2">
              {signedIn ? (
                <Link href="/dashboard" className={s.btnPrimary}>{c.nav.open}</Link>
              ) : (
                <>
                  <Link href="/signup" className={s.btnPrimary}>{c.nav.explore}</Link>
                  <Link href="/login" className={s.btnSecondary}>{c.nav.login}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
