"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, ChevronRight, Grid3x3, PackageOpen, Search, TriangleAlert, Clock, StickyNote, Inbox } from "lucide-react";
import type { MyCase } from "@/lib/data/dashboard";
import { moveStageAction } from "@/lib/actions/cases";
import { Card } from "@/components/ui/misc";
import { Badge, PriorityBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { daysUntil } from "@/lib/dates";
import { cn, trayCode } from "@/lib/utils";

type Group = { key: string; title: string; icon: React.ReactNode; tone: string; cases: MyCase[] };

/**
 * A technician's own bench: what is late, what is due today, what comes next and what is finished,
 * each with its tray number, instructions and a one-tap move to the next stage.
 */
export function MyWork({ cases, unassigned, today, dueSoonDays, compact }: {
  cases: MyCase[]; unassigned: number; today: string; dueSoonDays: number; compact?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [q, setQ] = React.useState("");

  const active = cases.filter((c) => c.lifecycle === "active");
  const groups: Group[] = [
    { key: "overdue", title: "Overdue", icon: <TriangleAlert />, tone: "text-danger", cases: active.filter((c) => daysUntil(c.due_date, today) < 0) },
    { key: "today", title: "Due today", icon: <CalendarClock />, tone: "text-warn", cases: active.filter((c) => daysUntil(c.due_date, today) === 0) },
    { key: "soon", title: "Due soon", icon: <Clock />, tone: "text-warn", cases: active.filter((c) => { const n = daysUntil(c.due_date, today); return n > 0 && n <= dueSoonDays; }) },
    { key: "later", title: "Later", icon: <Clock />, tone: "text-ink-2", cases: active.filter((c) => daysUntil(c.due_date, today) > dueSoonDays) },
    { key: "done", title: "Finished, waiting for delivery", icon: <Check />, tone: "text-ok", cases: cases.filter((c) => c.lifecycle === "completed") },
  ].filter((g) => g.cases.length > 0);

  function find(e: React.FormEvent) {
    e.preventDefault();
    const v = q.trim();
    if (v) router.push(`/cases?q=${encodeURIComponent(v)}`);
  }

  return (
    <section aria-labelledby="my-work-title" className="flex flex-col gap-4" data-tour="my-work">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="my-work-title" className={cn("font-display font-bold tracking-[-0.02em]", compact ? "text-xl" : "text-2xl")}>{t("My work")}</h2>
          <p className="mt-1 text-[14px] text-muted">
            {active.length
              ? t("{n} cases assigned to you are in production.", { n: active.length })
              : t("No cases are assigned to you right now.")}
          </p>
        </div>
        <form onSubmit={find} role="search" className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="tray-lookup" className="sr-only">{t("Find a case by tray number, case or patient")}</label>
          <div className="relative flex-1 sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="tray-lookup"
              inputMode="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Tray no., case or patient")}
              className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <Button type="submit" className="h-11">{t("Find")}</Button>
        </form>
      </div>

      {groups.length === 0 ? (
        <Card className="flex items-center gap-3 p-5 text-[14px] text-muted">
          <Inbox className="size-5 shrink-0" aria-hidden />
          <span>
            {t("Nothing on your bench.")}{" "}
            {unassigned > 0 && (
              <Link href="/cases?tech=none" className="font-medium text-primary hover:underline">
                {t("{n} active cases have no technician yet.", { n: unassigned })}
              </Link>
            )}
          </span>
        </Card>
      ) : (
        <div className={cn("grid gap-4", groups.length > 1 && "lg:grid-cols-2")}>
          {groups.map((g) => (
            <Card key={g.key} className="min-w-0 overflow-hidden p-0">
              <h3 className={cn("flex items-center gap-2 border-b border-line px-4 py-3 text-[14px] font-semibold [&_svg]:size-4", g.tone)}>
                {g.icon} {t(g.title)} <span className="ml-auto rounded-full bg-surface-2 px-2 text-xs tabular text-muted">{g.cases.length}</span>
              </h3>
              <ul className="divide-y divide-line">
                {g.cases.map((c) => <MyCaseRow key={c.id} c={c} today={today} dueSoonDays={dueSoonDays} />)}
              </ul>
            </Card>
          ))}
        </div>
      )}
      {groups.length > 0 && unassigned > 0 && (
        <p className="text-[13px] text-muted">
          <Link href="/cases?tech=none" className="font-medium text-primary hover:underline">
            {t("{n} active cases have no technician yet.", { n: unassigned })}
          </Link>
        </p>
      )}
    </section>
  );
}

function MyCaseRow({ c, today, dueSoonDays }: { c: MyCase; today: string; dueSoonDays: number }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const days = daysUntil(c.due_date, today);
  const nextLabel = c.next_stage_key === "completed" ? t("Mark completed")
    : c.next_stage_key === "delivered" ? t("Mark delivered")
    : c.next_stage_name ? t("Move to {0}", { 0: t(c.next_stage_name) }) : null;

  async function advance() {
    if (!c.next_stage_id) return;
    setBusy(true);
    const r = await moveStageAction(c.id, c.next_stage_id);
    setBusy(false);
    setConfirm(false);
    if (r.ok) { toast.success(t("{0} moved to {1}", { 0: c.reference, 1: t(c.next_stage_name!) })); router.refresh(); }
    else toast.error(r.error);
  }

  return (
    <li className="flex flex-col gap-2.5 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-11 min-w-14 shrink-0 flex-col items-center justify-center rounded-lg px-1.5 text-center font-mono text-[13px] font-bold tabular",
            c.tray_number ? "bg-occupied-soft text-occupied" : "border border-dashed border-line text-muted",
          )}
          title={c.tray_number ? `${t("Tray")} ${trayCode(c.tray_number)}` : t("Not in a tray yet")}
        >
          {c.tray_number ? (<><Grid3x3 className="size-3.5" aria-hidden /><span><span className="sr-only">{t("Tray")} </span>{trayCode(c.tray_number)}</span></>) : <span className="text-[11px] font-medium leading-tight">{t("No tray")}</span>}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Link href={`/cases/${c.id}`} className="font-semibold hover:underline">{c.reference}</Link>
            <PriorityBadge priority={c.priority} />
            {c.lifecycle === "active" && (
              days < 0 ? <Badge tone="danger" icon={<TriangleAlert />}>{fmt.due(c.due_date, today)}</Badge>
              : days <= dueSoonDays ? <Badge tone="warn" icon={<CalendarClock />}>{fmt.due(c.due_date, today)}</Badge>
              : <Badge tone="plain" icon={<CalendarClock />}>{fmt.day(c.due_date, "d MMM")}</Badge>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-muted">
            {t(c.service ?? c.category)} · {c.clinic}
          </p>
          <p className="mt-0.5 text-[13px] text-muted">{t("Stage")}: <span className="font-medium text-ink-2">{t(c.stage)}</span></p>
          {c.notes && (
            <p className="mt-1.5 flex gap-1.5 text-[13px] text-ink-2">
              <StickyNote className="mt-0.5 size-3.5 shrink-0 text-muted" aria-label={t("Instructions")} />
              <span className="line-clamp-2">{c.notes}</span>
            </p>
          )}
        </div>
      </div>
      {nextLabel && (
        <div className="flex gap-2 sm:pl-[68px]">
          <Button
            size="sm"
            variant={c.lifecycle === "completed" ? "secondary" : "primary"}
            className="min-h-10 flex-1 sm:flex-none"
            loading={busy}
            onClick={() => (c.next_stage_key === "delivered" ? setConfirm(true) : advance())}
          >
            {c.next_stage_key === "completed" ? <Check /> : c.next_stage_key === "delivered" ? <PackageOpen /> : <ChevronRight />}
            {nextLabel}
          </Button>
          <Link href={`/cases/${c.id}`} className={cn(buttonVariants({ size: "sm", variant: "ghost" }), "min-h-10")}>{t("Open case")}</Link>
        </div>
      )}
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        size="sm"
        title={t("Mark {0} as delivered?", { 0: c.reference })}
        description={t("Do this only when the work has left the laboratory. The tray stays occupied until someone confirms it is empty.")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>{t("Cancel")}</Button>
            <Button onClick={advance} loading={busy}><PackageOpen /> {t("Mark delivered")}</Button>
          </>
        }
      >
        <span />
      </Dialog>
    </li>
  );
}
