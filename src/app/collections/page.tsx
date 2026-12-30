import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Photo } from "@/components/ui/photo";
import { collections } from "@/data/collections";
import { cx, plural } from "@/lib/format";

export const metadata: Metadata = {
  title: "Collections",
  description: "Products picked to work together, room by room.",
};

export default function CollectionsPage() {
  return (
    <>
      <PageHeader title="Collections">Products picked to work together, room by room.</PageHeader>
      <ul className="shell grid gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-6">
        {collections.map(({ slug, name, photo, focus, summary, products }, index) => {
          // Two wide tiles, then a row of three, then the last one across.
          const wide = index < 2;
          const last = index === collections.length - 1;
          return (
            <li
              key={slug}
              className={cx("group relative", last ? "lg:col-span-6" : wide ? "lg:col-span-3" : "lg:col-span-2")}
            >
              <div
                className={cx(
                  "relative overflow-hidden rounded-panel bg-stone",
                  last ? "aspect-4/3 lg:aspect-3/1" : wide ? "aspect-4/3 lg:aspect-3/2" : "aspect-4/3",
                )}
              >
                <Photo
                  name={photo}
                  focus={focus}
                  alt=""
                  eager={wide}
                  sizes={last ? "(min-width: 1024px) 92vw, 100vw" : "(min-width: 640px) 48vw, 100vw"}
                  className="transition-transform duration-500 group-hover:scale-[1.025]"
                />
              </div>
              <h2 className="mt-4 text-2xl font-bold">
                <Link href={`/collections/${slug}`} className="after:absolute after:inset-0 after:rounded-panel group-hover:text-forest">
                  {name}
                </Link>
              </h2>
              <p className="mt-1 max-w-[48ch] text-muted">{summary}</p>
              <p className="mt-1 text-sm font-semibold">{plural(products.length, "product")}</p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
