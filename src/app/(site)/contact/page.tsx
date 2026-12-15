import { ContactView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("contact", "/contact");

export default function Page() {
  // Set DENTRACK_CONTACT_EMAIL (Vercel → Environment Variables) to show an address here.
  const raw = process.env.DENTRACK_CONTACT_EMAIL?.trim() ?? "";
  const email = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(raw) ? raw : null;
  return <ContactView email={email} />;
}
