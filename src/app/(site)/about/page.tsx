import { AboutView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("about", "/about");

export default function Page() {
  return <AboutView />;
}
