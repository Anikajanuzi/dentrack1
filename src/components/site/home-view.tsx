"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { EngravedTray } from "./engraved-tray";
import { Phone, Shot, s, useSiteCopy } from "./ui";
import { RevealGroup, RevealItem } from "./reveal";

export function HomeView() {
  const c = useSiteCopy();
  const h = c.home;
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className={cn(s.container, "grid items-center gap-12 pb-16 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10 lg:pb-24 lg:pt-24")}>
          <RevealGroup>
            <h1 className={s.display}>{h.title}</h1>
            <p className={cn(s.lead, "mt-6")}>{h.lead}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/signup" className={s.btnPrimary}>{c.nav.explore}</Link>
              <Link href="/login" className={s.btnSecondary}>{c.nav.login}</Link>
            </div>
            <p className={cn(s.small, "mt-4 max-w-sm")}>{h.ctaNote}</p>
          </RevealGroup>
          <RevealItem>
            <Shot name="dashboard" alt={h.shotAlt} priority sizes="(min-width: 1024px) 700px, 100vw" />
          </RevealItem>
        </div>
      </section>

      {/* The problem */}
      <section className="border-t border-line bg-bg">
        <div className={cn(s.container, "grid gap-6 py-20 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 lg:py-28")}>
          <h2 className={s.h2}>{h.problemTitle}</h2>
          <p className="text-[clamp(1.15rem,1rem+0.6vw,1.5rem)] leading-[1.5] text-ink-2">{h.problemBody}</p>
        </div>
      </section>

      {/* The tray idea */}
      <section className={s.onDark} aria-labelledby="tray-idea">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
            <EngravedTray number="024" className="mx-auto w-full max-w-[560px]" />
            <div>
              <h2 id="tray-idea" className={cn(s.h2, "text-white")}>{h.trayTitle}</h2>
              <p className={cn(s.lead, "mt-6")}>{h.trayBody}</p>
            </div>
          </div>

          <ol className="mt-20 grid gap-10 border-t border-white/10 pt-12 md:grid-cols-3 md:gap-8">
            {h.traySteps.map((step, i) => (
              <li key={step.t}>
                <span className="font-display text-[15px] font-semibold text-teal tabular" aria-hidden>{i + 1}</span>
                <h3 className={cn(s.h3, "mt-2 text-white")}>{step.t}</h3>
                <p className={cn(s.body, "mt-2.5")}>{step.d}</p>
              </li>
            ))}
          </ol>

          <div className="mt-16 grid items-start gap-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
            <Shot name="crop-tray-cards" alt={h.trayCardsAlt} sizes="(min-width: 1024px) 760px, 100vw" />
            <Shot name="crop-tray-in-case" alt={h.trayInCaseAlt} sizes="(min-width: 1024px) 380px, 100vw" />
          </div>
        </div>
      </section>

      {/* Production stages */}
      <section aria-labelledby="flow">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <div className="max-w-2xl">
            <h2 id="flow" className={s.h2}>{h.flowTitle}</h2>
            <p className={cn(s.lead, "mt-5")}>{h.flowBody}</p>
          </div>
          <div className="relative mt-14">
            {/* the line behind the stages: done up to the current stage, then still to come */}
            <div aria-hidden className="absolute bottom-3 left-[11px] top-3 w-0.5 bg-[linear-gradient(180deg,var(--primary)_50%,var(--border-strong)_50%)] sm:bottom-auto sm:left-[10%] sm:right-[10%] sm:top-[11px] sm:h-0.5 sm:w-auto sm:bg-[linear-gradient(90deg,var(--primary)_50%,var(--border-strong)_50%)]" />
            <ol className="relative grid gap-[1.1rem] sm:grid-cols-5 sm:gap-0" aria-label={h.flowTitle}>
              {h.stages.map((st, i) => (
                <li key={st} className="flex items-center gap-3 sm:flex-col sm:gap-2.5 sm:text-center">
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border-2 bg-surface",
                      i < 2 ? "border-primary bg-primary" : i === 2 ? "border-primary shadow-[0_0_0_5px_color-mix(in_srgb,var(--primary)_18%,transparent)]" : "border-line-strong",
                    )}
                  >
                    {i < 2 && <Check className="size-3.5 text-white" strokeWidth={3} />}
                  </span>
                  <span className={cn("text-[15px]", i === 2 ? "font-semibold text-ink" : "text-ink-2")}>{st}</span>
                </li>
              ))}
            </ol>
          </div>
          <p className={cn(s.small, "mt-8")}>{h.flowNote}</p>
          <Shot name="case-workflow" alt={h.flowAlt} className="mt-12" sizes="(min-width: 1200px) 1136px, 100vw" />
        </div>
      </section>

      {/* Features: alternating rows of real screens */}
      <section className="border-t border-line bg-bg" aria-labelledby="features">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <h2 id="features" className={cn(s.h2, "max-w-2xl")}>{h.featuresTitle}</h2>
          <div className="mt-16 flex flex-col gap-20 lg:gap-28">
            {h.features.map((f, i) => (
              <div key={f.t} className={cn("grid items-center gap-8 lg:gap-14", i % 2 === 1 ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
                <div className={cn(i % 2 === 1 && "lg:order-2")}>
                  <h3 className={cn(s.h3, "text-[1.6rem]")}>{f.t}</h3>
                  <p className={cn(s.body, "mt-4 text-[1.05rem]")}>{f.d}</p>
                </div>
                <Shot name={f.img} alt={f.alt} className={cn(i % 2 === 1 && "lg:order-1")} />
              </div>
            ))}
          </div>

          <div className="mt-24 grid gap-10 border-t border-line pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <h3 className={cn(s.h3, "text-[1.6rem]")}>{h.alsoTitle}</h3>
            <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
              {h.also.map((a) => (
                <li key={a} className="flex gap-3 text-[1.02rem] text-ink-2">
                  <Check className="mt-1 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Two points of view */}
      <section aria-labelledby="roles">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <h2 id="roles" className={cn(s.h2, "max-w-2xl")}>{h.rolesTitle}</h2>
          <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-line">
            <div className="lg:pr-14">
              <h3 className={cn(s.h3, "text-[1.5rem]")}>{h.ownerTitle}</h3>
              <p className={cn(s.body, "mt-3")}>{h.ownerBody}</p>
              <Link href="/for-laboratories" className={cn(s.link, "mt-5 inline-block")}>{h.more}<span className="sr-only">: {h.ownerTitle}</span></Link>
              <Shot name="crop-lab-overview" alt={c.how.shotAlt} className="mt-10" sizes="(min-width: 1024px) 520px, 100vw" />
            </div>
            <div className="lg:pl-14">
              <h3 className={cn(s.h3, "text-[1.5rem]")}>{h.techTitle}</h3>
              <p className={cn(s.body, "mt-3")}>{h.techBody}</p>
              <Link href="/for-technicians" className={cn(s.link, "mt-5 inline-block")}>{h.more}<span className="sr-only">: {h.techTitle}</span></Link>
              <Phone name="mobile-trays" alt={c.techs.shotAlt} className="mx-auto mt-10 w-[min(280px,72%)]" />
            </div>
          </div>
        </div>
      </section>

      {/* Getting started (a real sequence) */}
      <section className="border-t border-line bg-bg" aria-labelledby="start">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <h2 id="start" className={cn(s.h2, "max-w-2xl")}>{h.startTitle}</h2>
          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {h.start.map((st, i) => (
              <li key={st.t} className="border-t-2 border-primary/70 pt-6">
                <span className="font-display text-[15px] font-semibold text-primary tabular" aria-hidden>{i + 1}</span>
                <h3 className={cn(s.h3, "mt-2")}>{st.t}</h3>
                <p className={cn(s.body, "mt-2.5")}>{st.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Closing />
    </>
  );
}

/** Closing call to action, shared by every page. */
export function Closing() {
  const c = useSiteCopy();
  return (
    <section className={s.onDark}>
      <div className={cn(s.container, "grid items-center gap-10 py-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24")}>
        <div>
          <h2 className={cn(s.h2, "text-white")}>{c.home.closingTitle}</h2>
          <p className={cn(s.lead, "mt-5")}>{c.home.closingBody}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/signup" className={s.btnPrimary}>{c.nav.explore}</Link>
            <Link href="/login" className={s.btnSecondary}>{c.nav.login}</Link>
          </div>
        </div>
        <EngravedTray number="001" className="mx-auto hidden w-full max-w-[380px] lg:block" />
      </div>
    </section>
  );
}
