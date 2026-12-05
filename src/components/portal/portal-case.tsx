"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, MessageCircleQuestion, Send } from "lucide-react";
import type { PortalCase } from "@/lib/data/portal";
import { portalMessageAction } from "@/lib/actions/portal";
import { Card } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { PORTAL_STEPS, PortalStatusBadge, portalStatusMeta } from "./status";

export function PortalCaseView({ c }: { c: PortalCase }) {
  const { t, fmt } = useI18n();
  const reached = new Map(c.timeline.map((x) => [x.status, x.at]));
  const current = PORTAL_STEPS.indexOf(c.status);
  const openQuestion = [...c.messages].reverse().find((m) => m.side === "lab" && m.kind === "question");
  const answered = openQuestion && c.messages.some((m) => m.side === "dentist" && m.created_at > openQuestion.created_at);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/portal" className="inline-flex w-fit items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t("All cases")}
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-[1.7rem] font-bold tracking-[-0.03em]">{c.patient_reference ?? c.reference}</h1>
          <PortalStatusBadge status={c.status} />
        </div>
        <p className="mt-1 text-[14px] text-muted">
          {t(c.service ?? c.category)}{c.units > 1 ? ` × ${c.units}` : ""} · {c.laboratory} · {c.reference}
        </p>
      </div>

      {c.status !== "cancelled" && (
        <Card className="p-5">
          <h2 className="sr-only">{t("Progress")}</h2>
          <ol className="grid gap-3 sm:grid-cols-4">
            {PORTAL_STEPS.map((s, i) => {
              const done = i <= current;
              const at = reached.get(s);
              return (
                <li key={s} className="flex items-start gap-2.5 sm:flex-col">
                  <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold",
                    done ? "border-primary bg-primary text-primary-fg" : "border-line text-muted")} aria-hidden>
                    {done ? <Check className="size-4" /> : i + 1}
                  </span>
                  <span>
                    <span className={cn("block text-[14px] font-medium", !done && "text-muted")}>
                      {t(portalStatusMeta[s].label)}
                      <span className="sr-only"> — {done ? t("done") : t("not yet")}</span>
                    </span>
                    {at && <span className="block text-xs text-muted">{fmt.dateTime(at, c.timezone)}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
          {c.status !== "delivered" && (
            <p className="mt-4 border-t border-line pt-3 text-[14px]">{t("Expected")}: <strong>{fmt.day(c.due_date, "EEEE d MMMM")}</strong></p>
          )}
        </Card>
      )}

      <Card className="p-5">
        <h2 className="mb-3 text-[15px] font-semibold">{t("Details")}</h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[14px] sm:grid-cols-4">
          {([
            ["Received", fmt.day(c.received_date)],
            ["Tooth numbers", c.tooth_numbers ?? "—"],
            ["Shade", c.shade ?? "—"],
            ["Units", String(c.units)],
          ] as const).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{t(k)}</dt><dd className="mt-0.5">{v}</dd></div>
          ))}
        </dl>
      </Card>

      <Messages c={c} highlightQuestion={openQuestion && !answered ? openQuestion.id : null} />
    </div>
  );
}

function Messages({ c, highlightQuestion }: { c: PortalCase; highlightQuestion: string | null }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [body, setBody] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    const r = await portalMessageAction(c.id, body);
    setBusy(false);
    if (r.ok) { setBody(""); toast.success(t("Message sent")); router.refresh(); } else toast.error(r.error);
  }

  return (
    <Card className="p-5">
      <h2 className="text-[15px] font-semibold">{t("Messages with the laboratory")}</h2>
      <p className="mt-0.5 text-[13px] text-muted">{t("Instructions, questions and answers about this case.")}</p>
      {c.messages.length > 0 ? (
        <ol className="mt-4 flex flex-col gap-3">
          {c.messages.map((m) => (
            <li key={m.id} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px]",
              m.side === "dentist" ? "self-end bg-primary/10" : "self-start bg-surface-2",
              m.id === highlightQuestion && "ring-2 ring-warn")}>
              <p className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                {m.kind === "question" && <span className="inline-flex items-center gap-1 font-semibold text-warn"><MessageCircleQuestion className="size-3.5" aria-hidden />{t("Question")}</span>}
                <span>{m.mine ? t("You") : m.author}</span> · <span>{fmt.dateTime(m.created_at, c.timezone)}</span>
              </p>
              <p className="whitespace-pre-wrap">{m.body}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-[14px] text-muted">{t("No messages yet.")}</p>
      )}
      {!c.archived && c.status !== "cancelled" && (
        <form onSubmit={send} className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          <label htmlFor="portal-reply" className="text-[13px] font-medium text-ink-2">
            {highlightQuestion ? t("Answer the laboratory's question") : t("Write to the laboratory")}
          </label>
          <Textarea id="portal-reply" rows={3} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
          <Button type="submit" className="min-h-11 self-end" loading={busy} disabled={!body.trim()}><Send /> {t("Send")}</Button>
        </form>
      )}
    </Card>
  );
}
