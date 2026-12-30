import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoArticle } from "@/components/site/info-article";
import { legalPages } from "@/data/info-pages";

/** Every page here is built ahead of time. Unknown addresses get a real 404. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => legalPages.map(({ slug }) => ({ doc: slug }));

const find = (doc: string) => legalPages.find(({ slug }) => slug === doc);

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  return { title: find((await params).doc)?.title ?? "Page not found" };
}

export default async function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  const page = find((await params).doc);
  if (!page) notFound();
  return <InfoArticle page={page} />;
}
