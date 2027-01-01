import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/ui/page-header";
import { Photo } from "@/components/ui/photo";
import { collections } from "@/data/collections";
import { getProducts } from "@/lib/catalog";
import { getProductSummaries } from "@/lib/catalog-server";

/** Every page here is built ahead of time. Unknown addresses get a real 404. */
export const ensureStatic = "navigation";
export const generateStaticParams = () => collections.map(({ slug }) => ({ slug }));

const find = (slug: string) => collections.find((collection) => collection.slug === slug);

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = find((await params).slug);
  return collection
    ? { title: collection.name, description: collection.summary }
    : { title: "Collection not found" };
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const collection = find((await params).slug);
  if (!collection) notFound();

  return (
    <div className="shell pt-4">
      <Breadcrumbs trail={[{ name: "Sets", href: "/collections" }, { name: collection.name }]} />
      <div className="mt-5 grid items-center gap-6 lg:grid-cols-[1fr_1.35fr] lg:gap-12">
        <div className="max-lg:order-last">
          <h1 className="text-4xl font-bold leading-[1.06] sm:text-5xl">{collection.name}</h1>
          <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-muted">{collection.intro}</p>
        </div>
        <div className="relative aspect-3/2 overflow-hidden bg-plaster">
          <Photo
            name={collection.photo}
            focus={collection.focus}
            alt=""
            eager
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
        </div>
      </div>
      <ul className="walled mt-12 pt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-11">
        {getProducts(await getProductSummaries(), collection.products).map((product) => (
          <li key={product.slug}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </div>
  );
}
