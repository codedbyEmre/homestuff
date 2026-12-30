import { Check } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/product/gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { Reviews } from "@/components/product/reviews";
import { ProductCarousel } from "@/components/shop/product-carousel";
import { Breadcrumbs } from "@/components/ui/page-header";
import { Rating } from "@/components/ui/rating";
import { categoryName, relatedProducts } from "@/lib/catalog";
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

  return (
    <>
      <div className="shell pt-4">
        <Breadcrumbs
          trail={[
            { name: "Shop", href: "/shop" },
            { name: categoryName(categories, product.category), href: `/shop?category=${product.category}` },
            { name: product.name },
          ]}
        />
        <div className="mt-5 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-14">
          <Gallery key={product.slug} product={product} />
          <div>
            <h1 className="text-4xl font-bold leading-[1.08] lg:text-[2.75rem]">{product.name}</h1>
            <Rating value={product.rating} reviews={product.reviews} className="mt-3 text-[0.9375rem]" />
            <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-muted">{product.blurb}</p>
            <div className="mt-6">
              <PurchasePanel key={product.slug} product={product} />
            </div>
          </div>
        </div>
      </div>

      <div className="shell mt-14">
        <div className="grid gap-12 rounded-panel bg-panel p-6 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <section aria-labelledby="features-title">
              <h2 id="features-title" className="text-2xl font-bold">
                What You Get
              </h2>
              <ul className="mt-4 grid gap-3.5">
                {product.features.map((feature) => (
                  <li key={feature} className="flex gap-3">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-leaf">
                      <Check className="size-3.5 text-forest" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="specs-title">
              <h2 id="specs-title" className="text-2xl font-bold">
                Specifications
              </h2>
              <dl className="mt-3 divide-y divide-line">
                {product.specs.map(({ label, value }) => (
                  <div key={label} className="grid grid-cols-[8.5rem_1fr] gap-4 py-2.5">
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
          <div className="border-t border-line pt-10">
            <Reviews product={product} />
          </div>
        </div>
      </div>

      <ProductCarousel key={product.slug} title="You May Also Like" products={relatedProducts(products.map(toSummary), product)} />
    </>
  );
}
