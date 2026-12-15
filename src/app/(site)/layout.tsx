import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session";
import { SiteNav } from "@/components/site/site-nav";
import { SiteFooter } from "@/components/site/site-footer";
import { s } from "@/components/site/styles";

// The public website. A separate route group from the application, (app), and from sign-in and
// sign-up, (auth): nothing here changes how the app, its sessions or its data behave.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  openGraph: { type: "website", siteName: "Dentrack", images: [{ url: "/site/og.png", width: 1200, height: 630, alt: "Dentrack" }] },
  twitter: { card: "summary_large_image", images: ["/site/og.png"] },
};

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // Only used to show "Open Dentrack" instead of "Log in" in the menu.
  const signedIn = Boolean(await getSessionUser());
  return (
    <div className={s.site}>
      <SiteNav signedIn={signedIn} />
      <main id="main">{children}</main>
      <SiteFooter />
    </div>
  );
}
