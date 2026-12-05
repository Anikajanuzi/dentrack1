"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import { ChevronDown, Info, TriangleAlert, Grid3x3 } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { caseSchema, type CaseInput } from "@/lib/validation/case";
import { createCaseAction } from "@/lib/actions/cases";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/misc";
import { D, money as toMoney } from "@/lib/finance";
import { cn, trayCode } from "@/lib/utils";
import type { getNewCaseOptions } from "@/lib/data/cases";

type Options = Awaited<ReturnType<typeof getNewCaseOptions>>;

const RECENT_KEY = "dentrack.recent-categories";
const readRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]"); } catch { return []; }
};
const rememberCategory = (id: string) => {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 4))); } catch { /* storage unavailable */ }
};

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Small chip buttons for one-tap choices (due date shortcuts, suggested trays, recent categories). */
function Chip({ active, onClick, children, label }: { active?: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors [&_svg]:size-3.5",
        active ? "border-primary bg-primary text-primary-fg" : "border-line bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2",
      )}
    >
      {children}
    </button>
  );
}

function Disclosure({ title, summary, open, onToggle, children, id }: {
  title: string; summary?: string; open: boolean; onToggle: () => void; children: React.ReactNode; id: string;
}) {
  const { t } = useI18n();
  return (
    <Card className="p-0">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-left md:px-6"
        >
          <span className="flex-1">
            <span className="block font-display text-[16px] font-semibold text-ink">{t(title)}</span>
            {summary && <span className="mt-0.5 block text-[13px] text-muted">{summary}</span>}
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-muted transition-transform", open && "rotate-180")} aria-hidden />
        </button>
      </h2>
      <div id={id} hidden={!open} className="grid gap-4 border-t border-line px-5 pb-6 pt-5 sm:grid-cols-2 md:px-6">
        {children}
      </div>
    </Card>
  );
}

/**
 * New case. The first card holds only what is needed to register incoming work
 * (clinic, patient reference, type of work, due date, tray, instructions). Everything else
 * stays available under "More details" and, for administrators, "Price".
 */
export function CaseForm({ o, presetTray }: { o: Options; presetTray?: string }) {
  const { fmt, t } = useI18n();
  const { register, handleSubmit, watch, setValue, setError, formState: { errors, isSubmitting, submitCount } } = useForm<CaseInput>({
    resolver: zodResolver(caseSchema),
    defaultValues: {
      priority: "normal",
      units: o.request?.units ?? 1,
      received_date: o.today,
      due_date: o.request?.requested_due_date && o.request.requested_due_date >= o.today ? o.request.requested_due_date : addDays(o.today, 7),
      ...(o.request ? {
        clinic_id: o.request.clinic_id,
        dentist_id: o.request.dentist_id,
        patient_reference: o.request.patient_reference,
        category_id: o.request.category_id ?? "",
        tooth_numbers: o.request.tooth_numbers ?? "",
        shade: o.request.shade ?? "",
        notes: [o.request.work_description, o.request.instructions].filter(Boolean).join("\n\n"),
      } : {}),
      tray_id: presetTray && o.trays.some((item) => item.id === presetTray) ? presetTray : "",
      technician_id: !o.isAdmin && o.myTechnicianId ? o.myTechnicianId : "",
    },
  });
  const [clinicId, categoryId, serviceId, unitsRaw, patientRef, dueDate, trayId, receivedDate] =
    watch(["clinic_id", "category_id", "service_id", "units", "patient_reference", "due_date", "tray_id", "received_date"]);
  const units = Number(unitsRaw || 1);

  const [moreOpen, setMoreOpen] = React.useState(false);
  const [priceOpen, setPriceOpen] = React.useState(false);
  const [recent, setRecent] = React.useState<string[]>([]);
  React.useEffect(() => setRecent(readRecent().filter((id) => o.categories.some((c) => c.id === id))), [o.categories]);

  const dentists = o.dentists.filter((d) => d.clinic_id === clinicId);
  const services = o.services.filter((s) => s.category_id === categoryId);
  const service = o.services.find((s) => s.id === serviceId);
  const listPrice = service?.price ? toMoney(D(service.price).times(units)) : null;
  const existingPatient = o.patients.find((p) => p.reference.toLowerCase() === (patientRef ?? "").trim().toLowerCase());
  const duplicate = clinicId && categoryId && patientRef?.trim()
    ? o.openCases.find((c) => c.clinic_id === clinicId && c.category_id === categoryId && (c.patient_reference ?? "").toLowerCase() === patientRef.trim().toLowerCase())
    : undefined;

  React.useEffect(() => {
    if (serviceId && !services.some((s) => s.id === serviceId)) setValue("service_id", "");
  }, [categoryId, serviceId, services, setValue]);

  // Open the section that holds a validation error, so it is never hidden from the user.
  const moreFields: (keyof CaseInput)[] = ["reference", "units", "received_date", "dentist_id", "service_id", "technician_id", "patient_name", "shade", "tooth_numbers"];
  const priceFields: (keyof CaseInput)[] = ["selling_price", "discount_amount", "estimated_direct_cost"];
  React.useEffect(() => {
    if (moreFields.some((k) => errors[k])) setMoreOpen(true);
    if (priceFields.some((k) => errors[k])) setPriceOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitCount, errors]);

  const submitted = React.useRef(false);
  const onSubmit = handleSubmit(async (v) => {
    if (submitted.current) return; // guard against double taps while the first request is in flight
    submitted.current = true;
    if (v.category_id) rememberCategory(v.category_id);
    const r = await createCaseAction(v, o.request?.id);
    // On success the action redirects to the new case, so we only get here on an error.
    submitted.current = false;
    if (r && !r.ok) {
      toast.error(r.error);
      Object.entries(r.fieldErrors ?? {}).forEach(([k, m]) => setError(k as keyof CaseInput, { message: m }));
    }
  });

  const dueShortcuts = [3, 5, 7, 10, 14].map((n) => addDays(receivedDate || o.today, n));
  const suggestedTrays = o.trays.slice(0, 4);
  const moreSummary = [
    t("Dentist"), t("Service"), t("Units"), t("Shade"), t("Tooth numbers"), t("Technician"), t("Priority"), t("Date received"),
  ].join(" · ");

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {o.request && (
        <Card className="border-l-4 border-l-info p-4 text-[14px]">
          <p className="font-semibold">{t("Request from {0}, {1}", { 0: o.request.dentist, 1: o.request.clinic })}</p>
          <p className="mt-1 text-[13px] text-muted">
            {t("Sent {0}", { 0: fmt.day(o.request.created_at.slice(0, 10), "d MMM") })}
            {o.request.requested_due_date && <> · {t("Requested for {0}", { 0: fmt.day(o.request.requested_due_date, "EEE d MMM") })}</>}
            {o.request.work_description && <> · {o.request.work_description}</>}
          </p>
        </Card>
      )}
      <Card data-tour="case-form" className="grid gap-5 p-5 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Dental clinic" htmlFor="clinic_id" error={errors.clinic_id?.message} required>
            <Select id="clinic_id" aria-invalid={!!errors.clinic_id} {...register("clinic_id")}>
              <option value="">{t("Choose a clinic")}</option>
              {o.clinics.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field
            label="Patient reference"
            htmlFor="patient_reference"
            error={errors.patient_reference?.message}
            required
            hint={patientRef?.trim() ? (existingPatient ? t("Existing patient — this case will be added to their history.") : t("New patient record will be created.")) : t("e.g. the clinic's patient code")}
          >
            <Input id="patient_reference" list="patient-refs" autoComplete="off" aria-invalid={!!errors.patient_reference} {...register("patient_reference")} />
            <datalist id="patient-refs">
              {o.patients.filter((p) => !clinicId || p.clinic_id === clinicId).map((p) => <option key={p.id} value={p.reference}>{p.full_name ?? ""}</option>)}
            </datalist>
          </Field>
        </div>

        <Field label="Prosthetic category" htmlFor="category_id" error={errors.category_id?.message} required>
          {recent.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("Recently used")}>
              {recent.map((id) => {
                const c = o.categories.find((x) => x.id === id)!;
                return <Chip key={id} active={categoryId === id} onClick={() => setValue("category_id", id, { shouldValidate: true })}>{t(c.name)}</Chip>;
              })}
            </div>
          )}
          <Select id="category_id" aria-invalid={!!errors.category_id} {...register("category_id")}>
            <option value="">{t("Choose a category")}</option>
            {o.categories.map((c) => <option key={c.id} value={c.id}>{t(c.name)}</option>)}
          </Select>
        </Field>

        {duplicate && (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-[13px] text-warn">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {t("This patient already has an open case of this type at this clinic:")}{" "}
              <Link href={`/cases/${duplicate.id}`} target="_blank" className="font-semibold underline">{duplicate.reference}</Link>.{" "}
              {t("Check it is not the same work before creating another case.")}
            </span>
          </p>
        )}

        <Field label="Due date" htmlFor="due_date" error={errors.due_date?.message} required>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("Quick due dates")}>
            {dueShortcuts.map((d, i) => (
              <Chip key={d} active={dueDate === d} onClick={() => setValue("due_date", d, { shouldValidate: true })} label={`${[3, 5, 7, 10, 14][i]} ${t("days")}: ${fmt.day(d, "EEEE d MMM")}`}>
                <span className="tabular">+{[3, 5, 7, 10, 14][i]}</span>
                <span className="text-[12px] opacity-80">{fmt.day(d, "EEE d MMM")}</span>
              </Chip>
            ))}
          </div>
          <Input id="due_date" type="date" className="sm:max-w-[calc(50%-0.5rem)]" aria-invalid={!!errors.due_date} {...register("due_date")} />
        </Field>

        <Field label="Tray" htmlFor="tray_id" hint={o.trays.length === 0 ? t("No trays are available right now.") : t("Place the work in this numbered tray, or leave it for later.")}>
          {suggestedTrays.length > 0 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("Available trays")}>
              {suggestedTrays.map((tr) => (
                <Chip key={tr.id} active={trayId === tr.id} onClick={() => setValue("tray_id", trayId === tr.id ? "" : tr.id)} label={`${t("Tray")} ${trayCode(tr.number)}`}>
                  <Grid3x3 aria-hidden /> <span className="font-mono tabular">{trayCode(tr.number)}</span>
                </Chip>
              ))}
            </div>
          )}
          <Select id="tray_id" className="sm:max-w-[calc(50%-0.5rem)]" {...register("tray_id")}>
            <option value="">{t("Not in a tray yet")}</option>
            {o.trays.map((item) => <option key={item.id} value={item.id}>{trayCode(item.number)}{item.label ? ` — ${item.label}` : ""}</option>)}
          </Select>
        </Field>

        <Field label="Instructions" htmlFor="notes" hint="From the dentist, or anything the bench should know.">
          <Textarea id="notes" rows={3} {...register("notes")} />
        </Field>
      </Card>

      <Disclosure id="case-more" title="More details" summary={moreSummary} open={moreOpen} onToggle={() => setMoreOpen((v) => !v)}>
        <Field label="Dentist" htmlFor="dentist_id" hint={!clinicId ? t("Choose a clinic first.") : dentists.length === 0 ? t("No dentists recorded for this clinic.") : undefined}>
          <Select id="dentist_id" disabled={!clinicId} {...register("dentist_id")}>
            <option value="">{t("Not specified")}</option>
            {dentists.map((d) => <option key={d.id} value={d.id}>{d.full_name}</option>)}
          </Select>
        </Field>
        <Field label="Patient name" htmlFor="patient_name" hint="Optional.">
          <Input id="patient_name" disabled={!!existingPatient} placeholder={existingPatient?.full_name ?? ""} {...register("patient_name")} />
        </Field>
        <Field label="Service" htmlFor="service_id" hint={categoryId && services.length === 0 ? t("No services configured in this category.") : !categoryId ? t("Choose a category first.") : undefined}>
          <Select id="service_id" disabled={!categoryId} {...register("service_id")}>
            <option value="">{t("Not specified")}</option>
            {services.map((s) => <option key={s.id} value={s.id}>{t(s.name)}</option>)}
          </Select>
        </Field>
        <Field label="Units" htmlFor="units" error={errors.units?.message} hint="Crowns, bridge units or appliances.">
          <Input id="units" type="number" min={1} max={64} {...register("units")} />
        </Field>
        <Field label="Shade" htmlFor="shade">
          <Input id="shade" placeholder="e.g. A2" {...register("shade")} />
        </Field>
        <Field label="Tooth numbers" htmlFor="tooth_numbers" hint="FDI notation, e.g. 14, 15, 16">
          <Input id="tooth_numbers" {...register("tooth_numbers")} />
        </Field>
        <Field label="Technician" htmlFor="technician_id">
          <Select id="technician_id" {...register("technician_id")}>
            <option value="">{t("Assign later")}</option>
            {o.technicians.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="priority">
          <Select id="priority" {...register("priority")}>
            <option value="low">{t("Low")}</option>
            <option value="normal">{t("Normal")}</option>
            <option value="high">{t("High")}</option>
            <option value="urgent">{t("Urgent")}</option>
          </Select>
        </Field>
        <Field label="Date received" htmlFor="received_date" error={errors.received_date?.message}>
          <Input id="received_date" type="date" {...register("received_date")} />
        </Field>
        <Field label="Case reference" htmlFor="reference" hint="Leave empty to number it automatically (C-YYYY-NNNN)." error={errors.reference?.message}>
          <Input id="reference" placeholder={t("Automatic")} {...register("reference")} />
        </Field>
      </Disclosure>

      {o.isAdmin && (
        <Disclosure
          id="case-price"
          title="Price"
          summary={listPrice ? t("Price list: {0}", { 0: fmt.money(listPrice, o.currency) }) : t("Visible to administrators only.")}
          open={priceOpen}
          onToggle={() => setPriceOpen((v) => !v)}
        >
          <p className="text-[13px] text-muted sm:col-span-2">{t("The price is saved with the case and never changes when the price list does.")}</p>
          <Field
            label={t("Selling price ({0})", { 0: o.currency })}
            htmlFor="selling_price"
            error={errors.selling_price?.message}
            hint={listPrice ? t("Leave empty to use the price list: {0}{1}.", { 0: fmt.money(listPrice, o.currency), 1: units > 1 ? ` (${units} units)` : "" }) : service ? t("This service has no list price yet.") : t("Enter a price, or choose a priced service.")}
          >
            <Input id="selling_price" inputMode="decimal" placeholder={listPrice ?? "0.00"} {...register("selling_price")} />
          </Field>
          <Field label={t("Discount ({0})", { 0: o.currency })} htmlFor="discount_amount" error={errors.discount_amount?.message}>
            <Input id="discount_amount" inputMode="decimal" placeholder="0.00" {...register("discount_amount")} />
          </Field>
          <Field
            label={t("Estimated direct cost ({0})", { 0: o.currency })}
            htmlFor="estimated_direct_cost"
            className="sm:col-span-2"
            error={errors.estimated_direct_cost?.message}
            hint="Optional planning figure. It is shown as an estimate and never counted as a recorded cost."
          >
            <Input id="estimated_direct_cost" inputMode="decimal" className="sm:max-w-[calc(50%-0.5rem)]" {...register("estimated_direct_cost")} />
          </Field>
        </Disclosure>
      )}

      {!o.isAdmin && (
        <p className="flex items-center gap-2 text-[13px] text-muted"><Info className="size-4" /> {t("An administrator sets the price for this case.")}</p>
      )}
      <div className="sticky bottom-0 z-10 -mx-1 flex justify-end gap-2 border-t border-line bg-bg/90 px-1 py-3 backdrop-blur">
        <Link href="/cases" className="inline-flex h-11 items-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-surface-2">{t("Cancel")}</Link>
        <Button type="submit" size="lg" loading={isSubmitting}>{t("Create case")}</Button>
      </div>
    </form>
  );
}
