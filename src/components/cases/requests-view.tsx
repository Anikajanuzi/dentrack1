"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, X } from "lucide-react";
import type { listCaseRequests } from "@/lib/data/cases";
import { declineRequestAction } from "@/lib/actions/cases";
import { Card, EmptyState } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Data = Awaited<ReturnType<typeof listCaseRequests>>;
type Row = Data["rows"][number];

export function RequestsView({ d }: { d: Data }) {
  const { t } = useI18n();
  if (!d.available) {
    return <Card className="p-5 text-[14px] text-muted">{t("The dentist portal needs database migration 0009. Ask your administrator to apply it.")}</Card>;
  }
  const pending = d.rows.filter((r) => r.status === "submitted");
  const handled = d.rows.filter((r) => r.status !== "submitted");
  return (
    <div className="flex flex-col gap-6">
      {pending.length === 0 ? (
        <EmptyState icon={<Check />} title={t("No requests waiting")}>{t("Invite dentists from Clinics & patients → a clinic → Dentists, and their requests appear here.")}</EmptyState>
      ) : (
        <Card className="p-0"><ul className="divide-y divide-line">{pending.map((r) => <PendingRow key={r.id} r={r} isAdmin={d.isAdmin} />)}</ul></Card>
      )}
      {handled.length > 0 && (
        <section>
          <h2 className="mb-2 text-[15px] font-semibold">{t("Handled in the last 30 days")}</h2>
          <Card className="p-0">
            <ul className="divide-y divide-line">
              {handled.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-[14px]">
                  <span className="font-medium">{r.patient_reference}</span>
                  <span className="text-muted">{r.dentist} · {r.clinic}</span>
                  <span className="ml-auto">
                    {r.status === "accepted" && r.case_id
                      ? <Link href={`/cases/${r.case_id}`} className="font-medium text-primary hover:underline">{t("Accepted as {0}", { 0: r.case_reference ?? "" })}</Link>
                      : <Badge tone={r.status === "declined" ? "danger" : "neutral"}>{t(r.status === "declined" ? "Declined" : "Withdrawn by the dentist")}</Badge>}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}

function PendingRow({ r, isAdmin }: { r: Row; isAdmin: boolean }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function decline() {
    setBusy(true);
    const res = await declineRequestAction(r.id, reason);
    setBusy(false);
    if (res.ok) { setOpen(false); toast.success(t("Request declined")); router.refresh(); } else toast.error(res.error);
  }

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{r.patient_reference}</span>
          <span className="text-[13px] text-muted">{r.category ? t(r.category) : r.work_description}{r.units > 1 ? ` × ${r.units}` : ""}</span>
          {r.requested_due_date && <Badge tone="plain" icon={<CalendarClock />}>{t("Requested for {0}", { 0: fmt.day(r.requested_due_date, "EEE d MMM") })}</Badge>}
        </p>
        <p className="mt-0.5 text-[13px] text-muted">{r.dentist} · {r.clinic} · {t("Sent {0}", { 0: fmt.day(r.created_at.slice(0, 10), "d MMM") })}</p>
        {(r.tooth_numbers || r.shade) && <p className="mt-0.5 text-[13px] text-muted">{[r.tooth_numbers && `${t("Teeth")}: ${r.tooth_numbers}`, r.shade && `${t("Shade")}: ${r.shade}`].filter(Boolean).join(" · ")}</p>}
        {r.instructions && <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-[13.5px] text-ink-2">{r.instructions}</p>}
      </div>
      <div className="flex gap-2">
        <Link href={`/cases/new?request=${r.id}`} className={cn(buttonVariants(), "min-h-10")}><Check /> {t("Accept")}</Link>
        {isAdmin && <Button variant="secondary" className="min-h-10" onClick={() => setOpen(true)}><X /> {t("Decline")}</Button>}
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={t("Decline this request?")}
        description={t("The dentist sees your reason in the portal.")}
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>{t("Cancel")}</Button><Button variant="danger" loading={busy} disabled={reason.trim().length < 3} onClick={decline}>{t("Decline request")}</Button></>}
      >
        <Field label="Reason" htmlFor={`reason-${r.id}`}>
          <Textarea id={`reason-${r.id}`} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
        </Field>
      </Dialog>
    </li>
  );
}
