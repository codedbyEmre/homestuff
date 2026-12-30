import type { Metadata } from "next";
import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { PageHeader } from "@/components/ui/page-header";
import { posts, type Post } from "@/data/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Short, practical reads on lighting, storage, plants and smart homes.",
};

const Meta = ({ post }: { post: Post }) => (
  <p className="text-sm text-muted">
    {post.date}, {post.minutes} min read
  </p>
);

export default function BlogPage() {
  const [latest, ...older] = posts;
  return (
    <>
      <PageHeader title="Blog">Short, practical reads on making a home work better.</PageHeader>
      <div className="shell">
        <article className="group relative grid items-center gap-6 overflow-hidden rounded-panel bg-panel md:grid-cols-[1.35fr_1fr] lg:gap-6">
          <div className="relative aspect-3/2 self-stretch bg-stone md:aspect-auto md:min-h-[26rem]">
            <Photo name={latest.photo} alt="" eager sizes="(min-width: 768px) 58vw, 100vw" />
          </div>
          <div className="px-6 pb-8 md:py-8 md:pr-10">
            <Meta post={latest} />
            <h2 className="mt-2 text-3xl font-bold leading-[1.12] lg:text-4xl">
              <Link href={`/blog/${latest.slug}`} className="after:absolute after:inset-0 after:rounded-panel group-hover:text-forest">
                {latest.title}
              </Link>
            </h2>
            <p className="mt-3 text-lg text-muted">{latest.summary}</p>
          </div>
        </article>
        <ul className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {older.map((post) => (
            <li key={post.slug} className="group relative">
              <div className="relative aspect-3/2 overflow-hidden rounded-card bg-stone">
                <Photo name={post.photo} focus={post.focus} ratio="3:2" alt="" sizes="(min-width: 1024px) 31vw, (min-width: 640px) 47vw, 100vw" />
              </div>
              <div className="mt-4">
                <Meta post={post} />
                <h2 className="mt-1 text-xl font-bold leading-snug">
                  <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0 after:rounded-card group-hover:text-forest">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-1.5 text-muted">{post.summary}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
