// The dentist portal: a separate, simple space for dentists invited by a laboratory.
// Every value shown comes from SECURITY DEFINER database functions that check the dentist's access.
export const dynamic = "force-dynamic";

import { getPortalSession } from "@/lib/data/portal";
import { PortalHeader } from "@/components/portal/portal-header";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const s = await getPortalSession();
  return (
    <div className="min-h-dvh bg-bg">
      <PortalHeader name={s.fullName} />
      <main id="main" className="mx-auto max-w-4xl px-4 pb-20 pt-6 sm:px-6 sm:pt-8">{children}</main>
    </div>
  );
}
