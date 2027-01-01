import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MiniPlan } from "@/components/plan/mini-plan";
import { Gallery } from "@/components/product/gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { ProductGrid } from "@/components/shop/product-card";
import { roomHref } from "@/data/rooms";
import { categoryName, roommates } from "@/lib/catalog";
import { getCatalog, toSummary } from "@/lib/catalog-server";
import { photoUrl } from "@/lib/photo";

/** Known products are built ahead of time, new ones on their first visit. Unknown addresses get a real 404. */
export const ensureStatic = "navigation";
export const generateStaticParams = async () => (await getCatalog()).products.map(({ slug }) => ({ slug }));

const find = async (slug: string) => (await getCatalog()).products.find((product) => product.slug === slug);

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await find((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.blurb,
    openGraph: { images: [`${photoUrl(product.photo, { ratio: "1.91:1" })}&w=1200&q=75`] },
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = await find((await params).slug);
  if (!product) notFound();
  const { categories, products } = await getCatalog();
  const room = categoryName(categories, product.category);

  return (
    <>
      <div className="shell grid items-start gap-x-14 gap-y-8 pt-4 lg:grid-cols-[1.45fr_1fr] lg:pt-8">
        <div>
          <Gallery key={product.slug} product={product} />
          <div className="mt-12 grid gap-x-10 gap-y-10 max-lg:hidden xl:grid-cols-2">
            <Details product={product} />
          </div>
        </div>
        <div className="lg:sticky lg:top-26">
          <Link
            href={roomHref(product.category)}
            className="mb-6 flex items-end gap-4 font-medium underline-offset-4 hover:underline lg:mb-8"
          >
            <MiniPlan lit={product.category} className="w-32 shrink-0 lg:w-40" />
            <span className="leading-tight">{room}</span>
          </Link>
          <h1 className="text-[2.625rem] font-bold leading-none tracking-[-0.03em] lg:text-[3.25rem]">{product.name}</h1>
          <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-muted">{product.blurb}</p>
          <PurchasePanel key={product.slug} product={product} />
          <div className="mt-10 grid gap-9 lg:hidden">
            <Details product={product} />
          </div>
        </div>
      </div>

      <section aria-labelledby="roommates-title" className="shell mt-16 lg:mt-24">
        <div className="walled pt-6 lg:pt-8">
          <h2 id="roommates-title" className="mb-6 text-3xl font-bold tracking-[-0.03em] lg:text-4xl">
            Also in the {room.toLowerCase()}
          </h2>
          <ProductGrid products={roommates(products.map(toSummary), product)} className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4" />
        </div>
      </section>
    </>
  );
}

function Details({ product }: { product: { features: string[]; specs: { label: string; value: string }[] } }) {
  return (
    <>
      <section>
        <h2 className="text-xl font-bold">What it does</h2>
        <ul className="mt-3 grid gap-2.5">
          {product.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-bold">Measurements and details</h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5">
          {product.specs.map(({ label, value }) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
