"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { asUser, dbErrorMessage } from "@/lib/db";
import { getSessionUser } from "@/lib/auth/session";
import { fromZod, type ActionResult } from "./result";

/** Run a dentist-portal call as the signed-in user. The database functions do every permission check. */
async function asDentist<T>(fn: (tx: Parameters<Parameters<typeof asUser>[1]>[0]) => Promise<T>, message?: string): Promise<ActionResult<T>> {
  const s = await getSessionUser();
  if (!s) return { ok: false, error: "Your session has expired. Please sign in again." };
  try {
    const data = await asUser(s.id, fn);
    revalidatePath("/portal", "layout");
    return { ok: true, data, message };
  } catch (e) {
    return { ok: false, error: dbErrorMessage(e) };
  }
}

const requestSchema = z.object({
  dentist_id: z.string().uuid("Choose the laboratory"),
  patient_reference: z.string().trim().min(1, "Enter a patient reference").max(60),
  category_id: z.union([z.literal(""), z.string().uuid()]).optional(),
  work_description: z.string().trim().max(200).optional(),
  units: z.coerce.number().int().min(1).max(64).optional(),
  tooth_numbers: z.string().trim().max(120).optional(),
  shade: z.string().trim().max(40).optional(),
  requested_due_date: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional(),
  instructions: z.string().trim().max(4000).optional(),
  submission_key: z.string().uuid(),
}).refine((v) => v.category_id || v.work_description, { message: "Choose the type of work", path: ["category_id"] });

export type RequestInput = z.input<typeof requestSchema>;

export async function submitRequestAction(input: RequestInput): Promise<ActionResult<string>> {
  const p = requestSchema.safeParse(input);
  if (!p.success) return fromZod(p.error);
  const { dentist_id, submission_key, ...rest } = p.data;
  const payload = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined && v !== ""));
  return asDentist(async (tx) => {
    const [r] = await tx<{ id: string }[]>`select submit_case_request(${dentist_id}, ${tx.json(payload)}, ${submission_key}) as id`;
    return r.id;
  }, "Request sent to the laboratory");
}

export async function withdrawRequestAction(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Request not found" };
  return asDentist((tx) => tx`select withdraw_case_request(${id})`.then(() => undefined), "Request withdrawn");
}

export async function portalMessageAction(caseId: string, body: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(caseId).success) return { ok: false, error: "Case not found" };
  const b = z.string().trim().min(1, "Write a message").max(4000).safeParse(body);
  if (!b.success) return { ok: false, error: b.error.issues[0].message };
  return asDentist((tx) => tx`select post_case_message(${caseId}, ${b.data}, 'shared', 'message')`.then(() => undefined), "Message sent");
}
