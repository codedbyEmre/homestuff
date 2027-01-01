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
    return <div className="min-h-[20rem] bg-page" aria-busy="true" />;
  }
  if (slugs.length > 0 && status === "failed") {
    return (
      <div className="walled">
        <CatalogNotice status={status} />
      </div>
    );
  }
  const saved = getProducts(catalog?.products ?? [], slugs);
  if (saved.length === 0) {
    return (
      <div className="walled py-12">
        <h2 className="text-2xl font-bold">Nothing saved yet</h2>
        <p className="mt-2 max-w-[38ch] text-muted">
          Choose “Save for later” on a product’s page and you will find it here next time.
        </p>
        <Link href="/shop" className="btn btn-solid mt-5">
          Look around
        </Link>
      </div>
    );
  }
  return (
    <ul className="walled pt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-11">
      {saved.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
