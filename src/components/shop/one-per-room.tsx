"use client";

import { useCatalog } from "@/lib/catalog-client";
import { ProductGrid } from "./product-card";

/**
 * One thing from every room for the "not found" page. Next.js sends that page along with every other one, so its
 * products are loaded only when it is really shown.
 */
export function OnePerRoom() {
  const { catalog, status } = useCatalog(true);
  if (status === "failed") return null;
  if (!catalog) return <div className="min-h-[27rem]" aria-busy="true" />;
  const picks = catalog.categories.flatMap(({ id }) => catalog.products.find(({ category }) => category === id) ?? []);
  return <ProductGrid products={picks.slice(0, 4)} />;
}
