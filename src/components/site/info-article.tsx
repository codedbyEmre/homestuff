import type { ReactNode } from "react";
import type { InfoPage } from "@/data/info-pages";
import { PageHeader } from "@/components/ui/page-header";

export function InfoArticle({ page, children }: { page: InfoPage; children?: ReactNode }) {
  return (
    <>
      <PageHeader title={page.title}>
        <p>{page.intro}</p>
      </PageHeader>
      <div className="shell">
        <div className="prose rounded-panel bg-panel p-6 leading-relaxed sm:p-10 [&>section:first-child>h2]:mt-0 [&>section]:max-w-[42rem]">
          {page.sections.map(({ heading, paragraphs, list }) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {list && (
                <ul>
                  {list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          {children}
        </div>
      </div>
    </>
  );
}
