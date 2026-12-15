import { LabsView } from "@/components/site/pages-view";
import { pageMetadata } from "../meta";

export const generateMetadata = () => pageMetadata("labs", "/for-laboratories");

export default function Page() {
  return <LabsView />;
}
