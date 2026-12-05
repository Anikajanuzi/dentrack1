import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { getPortal } from "@/lib/data/portal";
import { RequestForm } from "@/components/portal/request-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("New laboratory request") };
}

export default async function NewRequestPage() {
  const d = await getPortal();
  return <RequestForm accounts={d.accounts} categories={d.categories} today={d.today} />;
}
