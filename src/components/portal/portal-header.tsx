"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { LanguageSwitch, ThemeSwitch } from "@/components/shell/switches";
import { useI18n } from "@/components/i18n-provider";
import { signOut } from "@/app/(auth)/actions";

export function PortalHeader({ name }: { name: string }) {
  const { t } = useI18n();
  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/portal" className="flex items-center gap-2" aria-label={t("Dentist portal home")}>
          <BrandMark className="size-8" />
          <span className="flex flex-col leading-tight">
            <span className="font-display text-[15px] font-bold tracking-[0.08em]">DENTRACK</span>
            <span className="text-[11px] text-muted">{t("Dentist portal")}</span>
          </span>
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <ThemeSwitch />
          <LanguageSwitch />
          <span className="hidden text-[13px] text-ink-2 sm:inline">{name}</span>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-2 hover:bg-surface-2"
          >
            <LogOut className="size-4" aria-hidden /> {t("Sign out")}
          </button>
        </div>
      </div>
    </header>
  );
}
