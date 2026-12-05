import type { Metadata } from "next";
import { Inbox, ClipboardList } from "lucide-react";
import { getT } from "@/lib/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { listCases } from "@/lib/data/cases";
import { PageHeader } from "@/components/shell/page-header";
import { CaseTable } from "@/components/cases/case-table";
import { buttonVariants } from "@/components/ui/button-variants";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Cases") };
}

type SP = Promise<Record<string, string | undefined>>;

export default async function CasesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const t = await getT();
  const data = await listCases({ ...sp, page: Number(sp.page ?? 1) });
  return (
    <>
      <PageHeader icon={<ClipboardList />}
        title="Cases"
        description="Every prosthetic case in the laboratory. Delivered and cancelled cases move to the archive when you archive them."
        actions={<Link href="/cases/new" className={buttonVariants()}><Plus /> {t("New case")}</Link>}
      />
      {data.pendingRequests > 0 && (
        <Link href="/cases/requests" className="mb-4 flex items-center gap-2 rounded-xl border border-info/30 bg-info-soft px-4 py-3 text-[14px] font-medium text-info hover:brightness-95">
          <Inbox className="size-4" aria-hidden /> {t("{n} new requests from dentists are waiting", { n: data.pendingRequests })} →
        </Link>
      )}
      <Suspense>
        <CaseTable {...data} options={data.options} />
      </Suspense>
    </>
  );
}
