import type { Metadata } from "next";
import { getPortalCase } from "@/lib/data/portal";
import { PortalCaseView } from "@/components/portal/portal-case";

export const metadata: Metadata = { title: "Case" };

export default async function PortalCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getPortalCase(id);
  return <PortalCaseView c={c} />;
}
