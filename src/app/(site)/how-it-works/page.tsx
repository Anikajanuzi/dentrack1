import { HowView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("how", "/how-it-works");

export default function Page() {
  return <HowView />;
}
