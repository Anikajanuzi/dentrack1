"use client";

import Image from "next/image";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";
import { siteCopy } from "./copy";
import { s } from "./styles";

/** The website's text in the current language (switches instantly with the language switch). */
export function useSiteCopy() {
  const { lang } = useI18n();
  return siteCopy(lang);
}

/** Size of every screenshot in /public/site, so the layout never jumps while images load. */
const SHOTS: Record<string, [number, number]> = {
  dashboard: [1920, 1200],
  trays: [1920, 1200],
  cases: [1920, 1200],
  "case-detail": [1920, 1200],
  "case-workflow": [1920, 1200],
  "tech-dashboard": [1920, 1200],
  finance: [1920, 1200],
  "mobile-trays": [780, 1688],
  "mobile-dashboard": [780, 1688],
  "crop-tray-cards": [1600, 612],
  "crop-lab-overview": [1108, 556],
  "crop-tray-in-case": [884, 542],
  "crop-lab-overview-sq": [1242, 516],
};

/** Every screenshot exists in English and Albanian (…-sq.webp); show the one matching the visitor's language. */
function useShotFile(name: string) {
  const { lang } = useI18n();
  const file = lang === "sq" ? `${name}-sq` : name;
  return { file, size: SHOTS[file] ?? SHOTS[name] };
}

/** A real screenshot of the app (fictional demo data), in a quiet frame. */
export function Shot({ name, alt, className, priority, sizes = "(min-width: 1024px) 700px, 100vw" }: {
  name: keyof typeof SHOTS | string; alt: string; className?: string; priority?: boolean; sizes?: string;
}) {
  const { file, size } = useShotFile(name);
  const [w, h] = size ?? [1920, 1200];
  return (
    <div className={cn(s.shot, className)}>
      <Image src={`/site/${file}.webp`} alt={alt} width={w} height={h} sizes={sizes} priority={priority} />
    </div>
  );
}

export function Phone({ name, alt, className }: { name: string; alt: string; className?: string }) {
  const { file, size } = useShotFile(name);
  const [w, h] = size ?? [780, 1688];
  return (
    <div className={cn(s.phone, className)}>
      <Image src={`/site/${file}.webp`} alt={alt} width={w} height={h} sizes="(min-width: 1024px) 300px, 70vw" />
    </div>
  );
}

export { s };
