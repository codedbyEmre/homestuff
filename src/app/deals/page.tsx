import type { Metadata } from "next";
import Link from "next/link";
import { AddToCartButton } from "@/components/shop/buy-buttons";
import { ProductCard } from "@/components/shop/product-card";
import { Newsletter } from "@/components/site/newsletter";
import { Photo } from "@/components/ui/photo";
import { PageHeader } from "@/components/ui/page-header";
import { percentOff, Price } from "@/components/ui/price";
import { isOnSale } from "@/lib/catalog";
import { getProductSummaries } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "Deals",
  description: "Everything on sale right now, biggest reductions first.",
};

export default async function DealsPage() {
  const products = await getProductSummaries();
  const [top, ...rest] = products.filter(isOnSale).toSorted((a, b) => percentOff(b) - percentOff(a));
  if (!top) {
    return (
      <>
        <PageHeader title="Deals">Nothing is on sale right now. Subscribe below and we tell you when that changes.</PageHeader>
        <Newsletter />
      </>
    );
  }
  return (
    <>
      <PageHeader title="Deals">
        Everything on sale right now, biggest reductions first. Prices hold while stock lasts.
      </PageHeader>
      <div className="shell">
        <section
          aria-labelledby="top-deal"
          className="grid overflow-hidden rounded-panel bg-leaf md:grid-cols-[1fr_1.2fr]"
        >
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
            <p className="text-6xl font-bold tracking-[-0.045em] text-forest lg:text-8xl">{percentOff(top)}% off</p>
            <h2 id="top-deal" className="mt-4 text-3xl font-bold">
              <Link href={`/products/${top.slug}`} className="hover:underline">
                {top.name}
              </Link>
            </h2>
            <p className="mt-2 max-w-[42ch] text-lg">{top.blurb}</p>
            <Price product={top} className="mt-4 text-3xl" />
            <AddToCartButton product={top} className="btn-solid mt-6 min-h-13 self-start px-8" />
          </div>
          <div className="relative min-h-72 max-md:order-first md:min-h-[26rem]">
            <Photo name={top.photo} focus={top.focus} alt={top.name} eager sizes="(min-width: 768px) 55vw, 100vw" />
          </div>
        </section>
        <ul className="mt-5 grid grid-cols-2 gap-3 rounded-panel bg-panel p-4 sm:gap-4 sm:p-7 md:grid-cols-3 xl:gap-5">
          {rest.map((product) => (
            <li key={product.slug}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </div>
      <Newsletter />
    </>
  );
}
