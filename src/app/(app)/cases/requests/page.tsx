import type { Metadata } from "next";
import { Inbox } from "lucide-react";
import { getT } from "@/lib/i18n/server";
import { listCaseRequests } from "@/lib/data/cases";
import { PageHeader } from "@/components/shell/page-header";
import { RequestsView } from "@/components/cases/requests-view";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Requests from dentists") };
}

export default async function RequestsPage() {
  const d = await listCaseRequests();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader icon={<Inbox />} title="Requests from dentists" description="Work sent by dentists through the dentist portal. Accept a request to register it as a case." />
      <RequestsView d={d} />
    </div>
  );
}
