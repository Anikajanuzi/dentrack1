import type { Metadata } from "next";
import { getLang } from "@/lib/i18n/server";
import { siteCopy, type SiteCopy } from "@/components/site/copy";

type Page = "home" | "features" | "how" | "labs" | "techs" | "about" | "contact";

/** Title, description and canonical address of a public page, in the visitor's language. */
export async function pageMetadata(page: Page, path: string): Promise<Metadata> {
  const c: SiteCopy = siteCopy(await getLang());
  const { metaTitle, metaDesc } = c[page];
  return {
    title: page === "home" ? { absolute: metaTitle } : metaTitle,
    description: metaDesc,
    alternates: { canonical: path },
    openGraph: { title: metaTitle, description: metaDesc, url: path },
  };
}
