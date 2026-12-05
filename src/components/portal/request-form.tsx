"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { submitRequestAction } from "@/lib/actions/portal";
import { Card } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { useI18n } from "@/components/i18n-provider";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { PortalData } from "@/lib/data/portal";

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * A dentist's request for laboratory work. Short on purpose: the laboratory decides the tray,
 * technician, production stages and price when it accepts the request.
 */
export function RequestForm({ accounts, categories, today }: { accounts: PortalData["accounts"]; categories: PortalData["categories"]; today: string }) {
  const { t, fmt } = useI18n();
  const router = useRouter();
  const [dentistId, setDentistId] = React.useState(accounts[0]?.dentist_id ?? "");
  const account = accounts.find((a) => a.dentist_id === dentistId);
  const labCategories = categories.filter((c) => c.laboratory_id === account?.laboratory_id);
  const [f, setF] = React.useState({ patient_reference: "", category_id: "", work_description: "", units: "1", tooth_numbers: "", shade: "", requested_due_date: "", instructions: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  // One key per form: a double tap or a retry after a network error never creates two requests.
  const [key] = React.useState(() => crypto.randomUUID());
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    const r = await submitRequestAction({ ...f, dentist_id: dentistId, submission_key: key });
    if (r.ok) { router.push("/portal?sent=1"); return; }
    setBusy(false);
    setErrors(r.fieldErrors ?? {});
    toast.error(r.error);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <Link href="/portal" className="inline-flex w-fit items-center gap-1.5 text-[13px] text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> {t("All cases")}
      </Link>
      <div>
        <h1 className="font-display text-[1.7rem] font-bold tracking-[-0.03em]">{t("New laboratory request")}</h1>
        <p className="mt-1 text-[14px] text-muted">{t("The laboratory confirms the request and keeps you updated here.")}</p>
      </div>
      <Card className="grid gap-4 p-5 sm:grid-cols-2 md:p-6">
        {accounts.length > 1 && (
          <Field label="Laboratory" htmlFor="dentist_id" className="sm:col-span-2">
            <Select id="dentist_id" value={dentistId} onChange={(e) => setDentistId(e.target.value)}>
              {accounts.map((a) => <option key={a.dentist_id} value={a.dentist_id}>{a.laboratory} — {a.clinic}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Patient reference" htmlFor="patient_reference" required error={errors.patient_reference} hint="Your patient code. No full name is needed.">
          <Input id="patient_reference" autoComplete="off" value={f.patient_reference} onChange={set("patient_reference")} aria-invalid={!!errors.patient_reference} />
        </Field>
        <Field label="Type of work" htmlFor="category_id" required error={errors.category_id}>
          <Select id="category_id" value={f.category_id} onChange={set("category_id")} aria-invalid={!!errors.category_id}>
            <option value="">{t("Choose…")}</option>
            {labCategories.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
          </Select>
        </Field>
        {!f.category_id && (
          <Field label="Or describe the work" htmlFor="work_description" className="sm:col-span-2" hint="Only if the type of work is not in the list.">
            <Input id="work_description" value={f.work_description} onChange={set("work_description")} maxLength={200} />
          </Field>
        )}
        <Field label="Tooth numbers" htmlFor="tooth_numbers" hint="FDI notation, e.g. 14, 15, 16">
          <Input id="tooth_numbers" value={f.tooth_numbers} onChange={set("tooth_numbers")} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Shade" htmlFor="shade"><Input id="shade" placeholder="e.g. A2" value={f.shade} onChange={set("shade")} /></Field>
          <Field label="Units" htmlFor="units"><Input id="units" type="number" min={1} max={64} value={f.units} onChange={set("units")} /></Field>
        </div>
        <Field label="Needed by" htmlFor="requested_due_date" className="sm:col-span-2" error={errors.requested_due_date} hint="Optional. The laboratory confirms the date.">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("Quick dates")}>
            {[5, 7, 10, 14].map((n) => {
              const d = addDays(today, n);
              return (
                <button key={n} type="button" aria-pressed={f.requested_due_date === d}
                  onClick={() => setF((v) => ({ ...v, requested_due_date: d }))}
                  className={cn("min-h-9 rounded-full border px-3 text-[13px] font-medium",
                    f.requested_due_date === d ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface text-ink-2 hover:bg-surface-2")}>
                  {fmt.day(d, "EEE d MMM")}
                </button>
              );
            })}
          </div>
          <Input id="requested_due_date" type="date" min={today} className="sm:max-w-[calc(50%-0.5rem)]" value={f.requested_due_date} onChange={set("requested_due_date")} />
        </Field>
        <Field label="Instructions for the laboratory" htmlFor="instructions" className="sm:col-span-2">
          <Textarea id="instructions" rows={4} value={f.instructions} onChange={set("instructions")} maxLength={4000} />
        </Field>
      </Card>
      <div className="sticky bottom-0 -mx-1 flex justify-end gap-2 border-t border-line bg-bg/90 px-1 py-3 backdrop-blur">
        <Link href="/portal" className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-surface-2">{t("Cancel")}</Link>
        <Button type="submit" size="lg" loading={busy}><Send /> {t("Send request")}</Button>
      </div>
    </form>
  );
}
