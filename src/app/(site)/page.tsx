import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { HomeView } from "@/components/site/home-view";
import { pageMetadata } from "./meta";

export const generateMetadata = () => pageMetadata("home", "/");

export default async function Home() {
  // Signed-in people keep going straight to their dashboard, as before.
  if (await getSessionUser()) redirect("/dashboard");
  return <HomeView />;
}
