"use client";

import Link from "next/link";
import { CatalogNotice } from "@/components/shop/catalog-notice";
import { ProductCard } from "@/components/shop/product-card";
import { getProducts } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-client";
import { useHydrated, useWishlist } from "@/lib/store";

export function WishlistView() {
  const hydrated = useHydrated();
  const slugs = useWishlist();
  const { catalog, status } = useCatalog(slugs.length > 0);

  if (!hydrated || (slugs.length > 0 && status === "loading")) {
    return <div className="min-h-[20rem] rounded-panel bg-panel" aria-busy="true" />;
  }
  if (slugs.length > 0 && status === "failed") {
    return (
      <div className="rounded-panel bg-panel px-6">
        <CatalogNotice status={status} />
      </div>
    );
  }
  const saved = getProducts(catalog?.products ?? [], slugs);
  if (saved.length === 0) {
    return (
      <div className="rounded-panel bg-panel px-6 py-16 text-center">
        <h2 className="text-2xl font-bold">Nothing saved yet</h2>
        <p className="mx-auto mt-2 max-w-[38ch] text-muted">
          Tap the heart on any product and you will find it here next time.
        </p>
        <Link href="/shop" className="btn btn-solid mt-5">
          Browse Products
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 rounded-panel bg-panel p-4 sm:gap-4 sm:p-7 md:grid-cols-3 xl:grid-cols-4 xl:gap-5">
      {saved.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
