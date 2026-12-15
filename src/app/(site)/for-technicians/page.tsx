import { TechsView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("techs", "/for-technicians");

export default function Page() {
  return <TechsView />;
}
