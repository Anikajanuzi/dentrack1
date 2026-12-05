"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, MessageCircleQuestion, Plus, Send, Inbox, XCircle, Clock } from "lucide-react";
import type { getPortal } from "@/lib/data/portal";
import { withdrawRequestAction } from "@/lib/actions/portal";
import { Card } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { PortalStatusBadge } from "./status";

type Data = Awaited<ReturnType<typeof getPortal>>;
type Case = Data["cases"][number];

export function PortalHome({ d, sent }: { d: Data; sent?: boolean }) {
  const { t } = useI18n();
  React.useEffect(() => { if (sent) toast.success(t("Request sent to the laboratory")); }, [sent, t]);

  const needsAnswer = d.cases.filter((c) => c.question_open);
  const open = d.cases.filter((c) => !c.question_open && (c.status === "received" || c.status === "in_production" || c.status === "ready"));
  const done = d.cases.filter((c) => !c.question_open && (c.status === "delivered" || c.status === "cancelled")).slice(0, 10);
  const pending = d.requests.filter((r) => r.status === "submitted");
  const declined = d.requests.filter((r) => r.status === "declined");
  const labs = [...new Set(d.accounts.map((a) => a.laboratory))];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[1.9rem] font-bold leading-tight tracking-[-0.03em]">{t("Your laboratory work")}</h1>
          <p className="mt-1 text-[14px] text-muted">{t("Working with {0}", { 0: labs.join(", ") })}</p>
        </div>
        <Link href="/portal/new" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          <Plus /> {t("New request")}
        </Link>
      </div>

      {needsAnswer.length > 0 && (
        <Section title="The laboratory needs your answer" icon={<MessageCircleQuestion />} tone="text-warn">
          {needsAnswer.map((c) => <CaseRow key={c.id} c={c} today={d.today} />)}
        </Section>
      )}

      {pending.length > 0 && (
        <Section title="Requests waiting for the laboratory" icon={<Send />}>
          {pending.map((r) => <PendingRow key={r.id} r={r} />)}
        </Section>
      )}

      <Section title="In progress" icon={<Clock />} empty={t("No work in progress. Use “New request” to send a case to the laboratory.")}>
        {open.map((c) => <CaseRow key={c.id} c={c} today={d.today} />)}
      </Section>

      {declined.length > 0 && (
        <Section title="Declined requests" icon={<XCircle />}>
          {declined.map((r) => (
            <li key={r.id} className="px-4 py-3.5 text-[14px]">
              <p className="font-medium">{r.patient_reference} · {r.category ? t(r.category) : r.work_description}</p>
              <p className="mt-1 text-[13px] text-muted">{t("The laboratory's reason:")} <span className="text-ink-2">{r.decision_note}</span></p>
            </li>
          ))}
        </Section>
      )}

      {done.length > 0 && (
        <Section title="Delivered recently" icon={<Inbox />}>
          {done.map((c) => <CaseRow key={c.id} c={c} today={d.today} />)}
        </Section>
      )}
    </div>
  );
}

function Section({ title, icon, tone, children, empty }: { title: string; icon: React.ReactNode; tone?: string; children: React.ReactNode; empty?: string }) {
  const { t } = useI18n();
  const items = React.Children.toArray(children);
  return (
    <section aria-label={t(title)}>
      <h2 className={cn("mb-2 flex items-center gap-2 text-[15px] font-semibold [&_svg]:size-4", tone)}>{icon} {t(title)}</h2>
      <Card className="p-0">
        {items.length ? <ul className="divide-y divide-line">{items}</ul> : <p className="px-4 py-5 text-[14px] text-muted">{empty}</p>}
      </Card>
    </section>
  );
}

function CaseRow({ c, today }: { c: Case; today: string }) {
  const { t, fmt } = useI18n();
  const late = (c.status === "received" || c.status === "in_production") && c.due_date < today;
  return (
    <li>
      <Link href={`/portal/cases/${c.id}`} className="flex flex-col gap-1.5 px-4 py-3.5 hover:bg-surface-2 focus-visible:bg-surface-2 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{c.patient_reference ?? c.reference}</span>
            <span className="text-[13px] text-muted">{t(c.service ?? c.category)}{c.units > 1 ? ` × ${c.units}` : ""}</span>
          </p>
          <p className="mt-0.5 text-[13px] text-muted">
            {c.reference}
            {c.status !== "delivered" && c.status !== "cancelled" && (
              <> · <CalendarClock className="inline size-3.5 align-[-2px]" aria-hidden /> {t("Expected {0}", { 0: fmt.day(c.due_date, "EEE d MMM") })}{late && <span className="text-warn"> · {t("later than planned")}</span>}</>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {c.unread > 0 && <Badge tone="warn">{t("{n} new messages", { n: c.unread })}</Badge>}
          <PortalStatusBadge status={c.status} />
        </div>
      </Link>
    </li>
  );
}

function PendingRow({ r }: { r: Data["requests"][number] }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  return (
    <li className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{r.patient_reference} <span className="text-[13px] font-normal text-muted">{r.category ? t(r.category) : r.work_description}</span></p>
        <p className="mt-0.5 text-[13px] text-muted">
          {t("Sent {0}", { 0: fmt.day(r.created_at.slice(0, 10), "d MMM") })}
          {r.requested_due_date && <> · {t("Requested for {0}", { 0: fmt.day(r.requested_due_date, "EEE d MMM") })}</>}
        </p>
      </div>
      <Badge tone="info" icon={<Send />}>{t("Waiting for the laboratory")}</Badge>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-10"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          const res = await withdrawRequestAction(r.id);
          setBusy(false);
          if (res.ok) { toast.success(t("Request withdrawn")); router.refresh(); } else toast.error(res.error);
        }}
      >
        {t("Withdraw")}
      </Button>
    </li>
  );
}
