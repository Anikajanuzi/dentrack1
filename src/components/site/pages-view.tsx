"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Closing } from "./home-view";
import { EngravedTray } from "./engraved-tray";
import { Phone, Shot, s, useSiteCopy } from "./ui";
import { RevealGroup } from "./reveal";

function Intro({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line">
      <RevealGroup className={cn(s.container, "pb-16 pt-14 sm:pt-20 lg:pb-20 lg:pt-24")}>
        <h1 className={cn(s.display, "max-w-4xl")}>{title}</h1>
        <p className={cn(s.lead, "mt-6")}>{lead}</p>
        {children}
      </RevealGroup>
    </section>
  );
}

export function FeaturesView() {
  const f = useSiteCopy().features;
  return (
    <>
      <Intro title={f.title} lead={f.lead} />
      {f.sections.map((sec, i) => (
        <section key={sec.t} className={cn(i % 2 === 1 && "bg-bg", "border-b border-line")} aria-labelledby={`f-${i}`}>
          <div className={cn(s.container, "grid items-start gap-10 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-24")}>
            <div className="lg:sticky lg:top-28">
              <h2 id={`f-${i}`} className={s.h2}>{sec.t}</h2>
              <p className={cn(s.lead, "mt-4")}>{sec.d}</p>
              <ul className="mt-8 flex flex-col gap-3.5">
                {sec.points.map((p) => (
                  <li key={p} className="flex gap-3 text-ink-2">
                    <Check className="mt-1 size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <Shot name={sec.img} alt={sec.t} />
          </div>
        </section>
      ))}
      <Closing />
    </>
  );
}

export function HowView() {
  const c = useSiteCopy();
  const h = c.how;
  return (
    <>
      <Intro title={h.title} lead={h.lead} />
      <section className={s.onDark} aria-labelledby="loop">
        <div className={cn(s.container, "grid gap-14 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-28")}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="loop" className={cn(s.h2, "text-white")}>{h.loopTitle}</h2>
            <EngravedTray number="024" className="mt-10 w-full max-w-[460px]" />
          </div>
          <ol className="flex flex-col">
            {h.loop.map((st, i) => (
              <li key={st.t} className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-white/10 py-8 first:border-t-0 first:pt-0">
                <span className="font-display text-[1.6rem] font-semibold leading-none text-teal tabular" aria-hidden>{i + 1}</span>
                <div>
                  <h3 className={cn(s.h3, "text-white")}>{st.t}</h3>
                  <p className={cn(s.body, "mt-2.5")}>{st.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section aria-labelledby="why">
        <div className={cn(s.container, "grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28")}>
          <div>
            <h2 id="why" className={s.h2}>{h.whyTitle}</h2>
            <p className={cn(s.lead, "mt-6")}>{h.whyBody}</p>
          </div>
          <Shot name="crop-lab-overview" alt={h.shotAlt} sizes="(min-width: 1024px) 560px, 100vw" />
        </div>
      </section>
      <section className="border-t border-line bg-bg" aria-labelledby="day">
        <div className={cn(s.container, "py-20 lg:py-28")}>
          <h2 id="day" className={s.h2}>{h.dayTitle}</h2>
          <dl className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {h.day.map((d) => (
              <div key={d.t} className="border-t border-line-strong pt-5">
                <dt className={s.h3}>{d.t}</dt>
                <dd className={cn(s.body, "mt-2.5")}>{d.d}</dd>
              </div>
            ))}
          </dl>
          <Shot name="dashboard" alt={c.home.shotAlt} className="mt-16" sizes="(min-width: 1200px) 1136px, 100vw" />
        </div>
      </section>
      <Closing />
    </>
  );
}

function PointsPage({ title, lead, points, visual }: {
  title: string; lead: string; points: Array<{ t: string; d: string }>; visual: React.ReactNode;
}) {
  return (
    <>
      <Intro title={title} lead={lead} />
      <section>
        <div className={cn(s.container, "grid items-start gap-14 py-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:py-28")}>
          <dl className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {points.map((p) => (
              <div key={p.t}>
                <dt className={s.h3}>{p.t}</dt>
                <dd className={cn(s.body, "mt-2.5")}>{p.d}</dd>
              </div>
            ))}
          </dl>
          <div className="lg:sticky lg:top-28">{visual}</div>
        </div>
      </section>
      <Closing />
    </>
  );
}

export function LabsView() {
  const l = useSiteCopy().labs;
  return (
    <PointsPage
      title={l.title}
      lead={l.lead}
      points={l.points}
      visual={
        <div className="flex flex-col gap-6">
          <Shot name="dashboard" alt={l.shot2Alt} />
          <Shot name="finance" alt={l.shotAlt} />
        </div>
      }
    />
  );
}

export function TechsView() {
  const t = useSiteCopy().techs;
  return (
    <PointsPage
      title={t.title}
      lead={t.lead}
      points={t.points}
      visual={
        <div className="flex items-end justify-center gap-5">
          <Phone name="mobile-trays" alt={t.shotAlt} className="w-[min(300px,48%)]" />
          <Phone name="mobile-dashboard" alt={t.shot2Alt} className="w-[min(300px,48%)] translate-y-[-2.5rem]" />
        </div>
      }
    />
  );
}

export function AboutView() {
  const a = useSiteCopy().about;
  return (
    <>
      <Intro title={a.title} lead={a.lead} />
      <section aria-labelledby="principles">
        <div className={cn(s.container, "grid gap-14 py-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-28")}>
          <div>
            <h2 id="principles" className={s.h2}>{a.principlesTitle}</h2>
            <EngravedTray number="001" className="mt-10 hidden w-full max-w-[300px] lg:block" />
          </div>
          <dl className="flex flex-col">
            {a.principles.map((p) => (
              <div key={p.t} className="border-t border-line py-8 first:border-t-0 first:pt-0">
                <dt className={cn(s.h3, "text-[1.45rem]")}>{p.t}</dt>
                <dd className={cn(s.body, "mt-3 text-[1.05rem]")}>{p.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Closing />
    </>
  );
}

export function ContactView({ email }: { email: string | null }) {
  const c = useSiteCopy();
  const k = c.contact;
  return (
    <section>
      <div className={cn(s.container, "grid gap-16 pb-24 pt-14 sm:pt-20 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-24")}>
        <div>
          <h1 className={s.display}>{email ? k.title : k.noEmailTitle}</h1>
          {email ? (
            <>
              <p className={cn(s.lead, "mt-6")}>{k.lead}</p>
              <p className="mt-10 text-[15px] text-muted">{k.emailLabel}</p>
              <a href={`mailto:${email}`} className="mt-1 inline-block break-all font-display text-[clamp(1.5rem,1.1rem+1.6vw,2.4rem)] font-semibold tracking-[-0.02em] text-primary underline decoration-1 underline-offset-[6px] hover:decoration-2">
                {email}
              </a>
            </>
          ) : (
            <>
              <p className={cn(s.lead, "mt-6")}>{k.tryBody}</p>
              <Link href="/signup" className={cn(s.btnPrimary, "mt-9")}>{c.nav.explore}</Link>
            </>
          )}
        </div>
        <div className="flex flex-col gap-12 lg:pt-4">
          {email && (
            <div className="border-t border-line-strong pt-6">
              <h2 className={s.h3}>{k.tryTitle}</h2>
              <p className={cn(s.body, "mt-2.5")}>{k.tryBody}</p>
              <Link href="/signup" className={cn(s.btnPrimary, "mt-6")}>{c.nav.explore}</Link>
            </div>
          )}
          <div className="border-t border-line-strong pt-6">
            <h2 className={s.h3}>{k.customerTitle}</h2>
            <p className={cn(s.body, "mt-2.5")}>{k.customerBody}</p>
            <Link href="/login" className={cn(s.btnSecondary, "mt-6")}>{c.nav.login}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
