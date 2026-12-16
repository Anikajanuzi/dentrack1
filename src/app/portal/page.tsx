import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { getPortal } from "@/lib/data/portal";
import { PortalHome } from "@/components/portal/portal-home";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Dentist portal") };
}

export default async function PortalPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const [d, sp] = await Promise.all([getPortal(), searchParams]);
  return <PortalHome d={d} sent={sp.sent === "1"} />;
}
