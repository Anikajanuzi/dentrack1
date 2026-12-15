"use client";

import Link from "next/link";
import { BrandMark } from "@/components/shell/brand";
import { LanguageSwitch, ThemeSwitch } from "@/components/shell/switches";
import { cn } from "@/lib/utils";
import { SITE_LINKS } from "./site-nav";
import { s, useSiteCopy } from "./ui";

export function SiteFooter() {
  const c = useSiteCopy();
  const product = SITE_LINKS.slice(0, 4);
  const company = SITE_LINKS.slice(4);
  return (
    <footer className="border-t border-line bg-bg">
      <div className={cn(s.container, "grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
        <div className="max-w-xs">
          <Link href="/" className="flex items-center gap-2.5" aria-label={c.nav.home}>
            <BrandMark className="size-8" />
            <span className="font-display text-[17px] font-bold tracking-[0.12em] text-ink">DENTRACK</span>
          </Link>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">{c.footer.tagline}</p>
        </div>
        <FooterCol title={c.footer.product} links={product.map((l) => ({ href: l.href, label: c.nav[l.key] }))} />
        <FooterCol title={c.footer.company} links={company.map((l) => ({ href: l.href, label: c.nav[l.key] }))} />
        <FooterCol
          title={c.footer.account}
          links={[
            { href: "/login", label: c.nav.login },
            { href: "/signup", label: c.footer.signup },
          ]}
        />
      </div>
      <div className="border-t border-line">
        <div className={cn(s.container, "flex flex-col-reverse items-start justify-between gap-4 py-6 sm:flex-row sm:items-center")}>
          <p className="text-[13.5px] text-muted">© {new Date().getFullYear()} Dentrack. {c.footer.rights}</p>
          <div className="flex items-center gap-2" role="group" aria-label={c.footer.prefs}>
            <ThemeSwitch />
            <LanguageSwitch />
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: Array<{ href: string; label: string }> }) {
  return (
    <div>
      <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
      <ul className="mt-4 flex flex-col gap-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-[15px] text-muted transition-colors hover:text-ink">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
