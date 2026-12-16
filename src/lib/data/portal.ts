import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { asUser, type Tx } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";

/** True once migration 0009 (dentist portal) is applied. The app keeps working without it. */
export async function portalAvailable(tx: Tx): Promise<boolean> {
  const [r] = await tx<{ ok: boolean }[]>`select to_regclass('public.dentist_accounts') is not null as ok`;
  return r.ok;
}

/** Does this login have active dentist-portal access? Links any pending invitation first. */
export async function hasDentistAccess(userId: string): Promise<boolean> {
  return asUser(userId, async (tx) => {
    if (!(await portalAvailable(tx))) return false;
    await tx`select claim_dentist_invitations()`;
    const [r] = await tx<{ n: number }[]>`select count(*)::int as n from dentist_accounts where user_id = ${userId} and is_active`;
    return r.n > 0;
  });
}

export type PortalStatus = "received" | "in_production" | "ready" | "delivered" | "cancelled";

export interface PortalData {
  accounts: Array<{ dentist_id: string; dentist: string; clinic_id: string; clinic: string; laboratory_id: string; laboratory: string; currency: string; timezone: string }>;
  categories: Array<{ id: string; laboratory_id: string; name: string }>;
  cases: Array<{
    id: string; reference: string; patient_reference: string | null; category: string; service: string | null; units: number;
    tooth_numbers: string | null; shade: string | null; received_date: string; due_date: string; status: PortalStatus;
    completed_at: string | null; delivered_at: string | null; laboratory: string; unread: number; question_open: boolean;
  }>;
  requests: Array<{
    id: string; patient_reference: string; category: string | null; work_description: string | null; requested_due_date: string | null;
    status: "submitted" | "declined"; decision_note: string | null; created_at: string; laboratory: string;
  }>;
}

export const getPortalSession = cache(async () => {
  const session = await getSessionUser();
  if (!session) redirect("/login?error=session");
  const name = await asUser(session.id, async (tx) => {
    const [p] = await tx<{ full_name: string | null }[]>`select full_name from profiles where id = ${session.id}`;
    return p?.full_name ?? session.email;
  });
  return { ...session, fullName: name };
});

export async function getPortal(): Promise<PortalData & { today: string; fullName: string }> {
  const s = await getPortalSession();
  const data = await asUser(s.id, async (tx) => {
    if (!(await portalAvailable(tx))) return null;
    await tx`select claim_dentist_invitations()`;
    const [{ j }] = await tx<{ j: PortalData }[]>`select dentist_portal() as j`;
    return j;
  });
  if (!data || data.accounts.length === 0) redirect("/dashboard");
  const tz = data.accounts[0].timezone;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return { ...data, today, fullName: s.fullName };
}

export interface PortalCase {
  id: string; reference: string; status: PortalStatus; patient_reference: string | null; category: string; service: string | null;
  units: number; tooth_numbers: string | null; shade: string | null; received_date: string; due_date: string;
  completed_at: string | null; delivered_at: string | null; laboratory: string; timezone: string; archived: boolean;
  timeline: Array<{ status: PortalStatus; at: string }>;
  messages: Array<{ id: string; side: "lab" | "dentist"; kind: "message" | "question" | "due_date_change"; body: string; created_at: string; author: string; mine: boolean }>;
}

export async function getPortalCase(id: string): Promise<PortalCase> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await getPortalSession();
  try {
    return await asUser(s.id, async (tx) => {
      const [{ j }] = await tx<{ j: PortalCase }[]>`select dentist_case(${id}) as j`;
      await tx`select mark_case_messages_read(${id})`;
      return j;
    });
  } catch {
    notFound();
  }
}
