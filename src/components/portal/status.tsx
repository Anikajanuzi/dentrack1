"use client";

import { CircleDot, Inbox, PackageCheck, CircleCheck, Ban, Wrench } from "lucide-react";
import { Badge, type Tone } from "@/components/ui/badge";
import { useI18n } from "@/components/i18n-provider";
import type { PortalStatus } from "@/lib/data/portal";

export const PORTAL_STEPS: PortalStatus[] = ["received", "in_production", "ready", "delivered"];

export const portalStatusMeta: Record<PortalStatus, { label: string; tone: Tone; icon: React.ReactNode }> = {
  received: { label: "Received by the laboratory", tone: "info", icon: <Inbox /> },
  in_production: { label: "In production", tone: "occupied", icon: <Wrench /> },
  ready: { label: "Ready for delivery", tone: "ok", icon: <CircleCheck /> },
  delivered: { label: "Delivered", tone: "ok", icon: <PackageCheck /> },
  cancelled: { label: "Cancelled", tone: "neutral", icon: <Ban /> },
};

export function PortalStatusBadge({ status }: { status: PortalStatus }) {
  const { t } = useI18n();
  const m = portalStatusMeta[status] ?? { label: status, tone: "plain" as Tone, icon: <CircleDot /> };
  return <Badge tone={m.tone} icon={m.icon}>{t(m.label)}</Badge>;
}
