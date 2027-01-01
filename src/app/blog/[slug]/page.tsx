import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/ui/page-header";
import { Photo } from "@/components/ui/photo";
import { posts } from "@/data/posts";
import { getProducts } from "@/lib/catalog";
import { getProductSummaries } from "@/lib/catalog-server";

/** Every page here is built ahead of time. Unknown addresses get a real 404. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => posts.map(({ slug }) => ({ slug }));

const find = (slug: string) => posts.find((post) => post.slug === slug);

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = find((await params).slug);
  return post ? { title: post.title, description: post.summary } : { title: "Article not found" };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = find((await params).slug);
  if (!post) notFound();

  return (
    <>
      <article className="shell pt-4">
        <Breadcrumbs trail={[{ name: "Notes", href: "/blog" }, { name: post.title }]} />
        <header className="mx-auto mt-8 max-w-[46rem]">
          <h1 className="text-4xl font-bold leading-[1.08] sm:text-5xl">{post.title}</h1>
          <p className="mt-4 text-xl leading-relaxed text-muted">{post.summary}</p>
          <p className="mt-4 text-sm text-muted">
            {post.date}, {post.minutes} min read
          </p>
        </header>
        <div className="relative mt-8 aspect-3/2 overflow-hidden bg-plaster sm:aspect-2/1">
          <Photo name={post.photo} focus={post.focus} alt="" eager sizes="(min-width: 1376px) 1296px, 94vw" />
        </div>
        <div className="prose mx-auto mt-10 max-w-[42rem] text-lg leading-relaxed">
          {post.sections.map(({ heading, paragraphs, list }, index) => (
            <section key={index}>
              {heading && <h2>{heading}</h2>}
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
        </div>
      </article>
      <section aria-labelledby="mentioned-title" className="shell mt-16">
        <div className="walled pt-6 lg:pt-8">
          <h2 id="mentioned-title" className="mb-6 text-3xl font-bold tracking-[-0.03em] lg:text-4xl">
            Mentioned in this note
          </h2>
          <ProductGrid products={getProducts(await getProductSummaries(), post.products).slice(0, 4)} />
        </div>
      </section>
    </>
  );
}
