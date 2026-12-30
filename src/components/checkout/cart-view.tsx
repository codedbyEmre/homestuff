"use client";

import Link from "next/link";
import { CatalogNotice } from "@/components/shop/catalog-notice";
import { computeTotals, FREE_SHIPPING_FROM } from "@/lib/pricing";
import { useCart, useHydrated, usePromo } from "@/lib/store";
import { CartLines, EmptyCart, FreeShippingBar } from "./cart-lines";
import { PromoField, TotalRows } from "./order-summary";

export function CartView() {
  const hydrated = useHydrated();
  const { lines, status } = useCart();
  const promo = usePromo();

  if (!hydrated || status === "loading") {
    return <div className="min-h-[24rem] rounded-panel bg-panel" aria-busy="true" />;
  }
  if (status === "failed") {
    return (
      <div className="rounded-panel bg-panel px-6">
        <CatalogNotice status={status} />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="rounded-panel bg-panel px-6">
        <EmptyCart />
      </div>
    );
  }

  const totals = computeTotals(
    lines.map(({ product, qty }) => ({ price: product.price, qty })),
    { percentOff: promo?.percent },
  );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
      <div className="rounded-panel bg-panel p-5 sm:p-8">
        <CartLines lines={lines} />
      </div>
      <aside aria-label="Order summary" className="grid gap-5 rounded-panel bg-panel p-5 sm:p-7 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">Order Summary</h2>
        <FreeShippingBar remaining={totals.untilFreeShipping} total={FREE_SHIPPING_FROM} />
        <PromoField />
        <TotalRows totals={totals} />
        <Link href="/checkout" className="btn btn-solid min-h-12">
          Go to Checkout
        </Link>
        <Link href="/shop" className="link text-center text-[0.9375rem]">
          Keep shopping
        </Link>
      </aside>
    </div>
  );
}
