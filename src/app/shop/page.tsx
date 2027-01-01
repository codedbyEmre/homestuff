import type { Metadata } from "next";
import { ProductBrowser } from "@/components/shop/product-browser";
import { PAGE_SIZE } from "@/lib/catalog";
import { PreloadCatalog } from "@/lib/catalog-client";
import { getSummaries } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "All rooms",
  description: "Everything Antre sells, sorted by the room it belongs in.",
};

export default async function ShopPage() {
  const { categories, products } = await getSummaries();
  return (
    <>
      <PreloadCatalog />
      <ProductBrowser categories={categories} first={products.slice(0, PAGE_SIZE)} total={products.length} />
    </>
  );
}
