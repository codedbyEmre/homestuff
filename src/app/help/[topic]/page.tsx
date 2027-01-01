import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InfoArticle } from "@/components/site/info-article";
import { PageHeader } from "@/components/ui/page-header";
import { faq, helpPages } from "@/data/info-pages";

/** Every page here is built ahead of time. Unknown addresses get a real 404. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => [
  ...helpPages.map(({ slug }) => ({ topic: slug })),
  { topic: "faq" },
];

const find = (topic: string) => helpPages.find(({ slug }) => slug === topic);

export async function generateMetadata({ params }: PageProps<"/help/[topic]">): Promise<Metadata> {
  const { topic } = await params;
  return { title: topic === "faq" ? "Common questions" : (find(topic)?.title ?? "Page not found") };
}

const Contact = () => (
  <p className="mt-9 border-t border-line pt-6">
    Did not find your answer?{" "}
    <Link href="/contact" className="link font-semibold">
      Write to us
    </Link>
  </p>
);

export default async function HelpPage({ params }: PageProps<"/help/[topic]">) {
  const { topic } = await params;
  if (topic === "faq") {
    return (
      <>
        <PageHeader title="Common questions">The questions we get most often.</PageHeader>
        <div className="shell">
          <div className="walled pt-5">
            <div className="max-w-[48rem] divide-y divide-line">
              {faq.map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="flex list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown
                      className="size-5 shrink-0 text-wall transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="max-w-[62ch] pb-5 leading-relaxed text-muted">{answer}</p>
                </details>
              ))}
            </div>
            <Contact />
          </div>
        </div>
      </>
    );
  }

  const page = find(topic);
  if (!page) notFound();
  return (
    <InfoArticle page={page}>
      <Contact />
    </InfoArticle>
  );
}
