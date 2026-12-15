import { FeaturesView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("features", "/features");

export default function Page() {
  return <FeaturesView />;
}
