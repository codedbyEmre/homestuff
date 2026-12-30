"use client";

import { useCatalog } from "@/lib/catalog-client";
import { ProductCarousel } from "./product-carousel";

/**
 * Best sellers for the "not found" page. Next.js sends that page along with every other one, so its products are
 * loaded only when it is really shown.
 */
export function PopularProducts() {
  const { catalog, status } = useCatalog(true);
  if (status === "failed") return null;
  if (!catalog) return <div className="mt-10 min-h-[27rem]" aria-busy="true" />;
  const popular = catalog.products.filter(({ bestSeller }) => bestSeller).slice(0, 8);
  return <ProductCarousel title="Popular Right Now" products={popular} />;
}
