import type { Metadata } from "next";
import { ProductBrowser } from "@/components/shop/product-browser";
import { Newsletter } from "@/components/site/newsletter";
import { pageSize } from "@/lib/catalog";
import { PreloadCatalog } from "@/lib/catalog-client";
import { getSummaries } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "Shop",
  description: "Every HomeStuff product. Filter by category, price and rating.",
};

export default async function ShopPage() {
  const { categories, products } = await getSummaries();
  return (
    <>
      <div className="px-[clamp(0rem,1.6vw,1.25rem)] pt-2">
        <div className="mx-auto max-w-[84.75rem]">
          <PreloadCatalog />
          <ProductBrowser
            path="/shop"
            title="Shop All Products"
            heading="h1"
            categories={categories}
            first={products.slice(0, pageSize["/shop"])}
            total={products.length}
          />
        </div>
      </div>
      <Newsletter />
    </>
  );
}
