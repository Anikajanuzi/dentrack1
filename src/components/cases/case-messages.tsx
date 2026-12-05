"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageCircleQuestion, Send, Eye } from "lucide-react";
import type { CaseData } from "@/lib/data/cases";
import { markCaseMessagesReadAction, postCaseMessageAction } from "@/lib/actions/cases";
import { Card, RelativeTime } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/switch";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

/**
 * Conversation with the case's dentist. Everything here is visible to the dentist (in the portal,
 * if they use it). Laboratory-only notes stay in "Internal notes & files".
 */
export function CaseMessagesTab({ data }: { data: CaseData }) {
  const { t } = useI18n();
  const router = useRouter();
  const m = data.messaging!;
  const shared = m.messages.filter((x) => x.visibility === "shared");
  const [body, setBody] = React.useState("");
  const [question, setQuestion] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const lastQuestion = [...shared].reverse().find((x) => x.kind === "question" && x.author_side === "lab");
  const waiting = lastQuestion && !shared.some((x) => x.author_side === "dentist" && x.created_at > lastQuestion.created_at);

  React.useEffect(() => {
    if (m.unread > 0) markCaseMessagesReadAction(data.c.id).then(() => router.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.c.id]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || busy) return;
    setBusy(true);
    const r = await postCaseMessageAction(data.c.id, body, "shared", question ? "question" : "message");
    setBusy(false);
    if (r.ok) { setBody(""); setQuestion(false); toast.success(t("Message sent")); router.refresh(); } else toast.error(r.error);
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold">{t("Messages with {0}", { 0: data.c.dentist ?? t("the dentist") })}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            <Eye className="size-3.5" aria-hidden />
            {m.dentistHasPortal ? t("The dentist sees these messages in the dentist portal.") : t("Shared with the dentist. They can read and answer here once invited to the dentist portal.")}
          </p>
        </div>
        {waiting && <span className="inline-flex items-center gap-1 rounded-md bg-warn-soft px-2 py-1 text-xs font-medium text-warn"><MessageCircleQuestion className="size-3.5" aria-hidden /> {t("Waiting for the dentist's answer")}</span>}
      </div>

      <ol className="mt-4 flex flex-col gap-3">
        {shared.length === 0 && <li className="text-[13px] text-muted">{t("No messages yet.")}</li>}
        {shared.map((x) => (
          <li key={x.id} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14px]", x.author_side === "lab" ? "self-end bg-primary/10" : "self-start bg-surface-2")}>
            <p className="mb-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              {x.kind === "question" && <span className="inline-flex items-center gap-1 font-semibold text-warn"><MessageCircleQuestion className="size-3.5" aria-hidden />{t("Question")}</span>}
              <span className="font-medium text-ink-2">{x.author ?? (x.author_side === "dentist" ? t("Dentist") : t("Laboratory"))}</span>
              {x.author_side === "dentist" && <span>({t("dentist")})</span>} · <RelativeTime ts={x.created_at} />
            </p>
            <p className="whitespace-pre-wrap">{x.body}</p>
          </li>
        ))}
      </ol>

      {!data.c.archived_at && (
        <form onSubmit={send} className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
          <label htmlFor="case-message" className="text-[13px] font-medium text-ink-2">{t("Message to the dentist")}</label>
          <Textarea id="case-message" rows={3} value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex min-h-10 items-center gap-2 text-[13px]">
              <Checkbox checked={question} onCheckedChange={(v) => setQuestion(Boolean(v))} />
              {t("This is a question that needs an answer")}
            </label>
            <Button type="submit" loading={busy} disabled={!body.trim()} className="min-h-10"><Send /> {t("Send to dentist")}</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
