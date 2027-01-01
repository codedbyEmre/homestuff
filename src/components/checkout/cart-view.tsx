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
    return <div className="min-h-[24rem] bg-page" aria-busy="true" />;
  }
  if (status === "failed") {
    return (
      <div className="walled">
        <CatalogNotice status={status} />
      </div>
    );
  }
  if (lines.length === 0) {
    return (
      <div className="walled">
        <EmptyCart />
      </div>
    );
  }

  const totals = computeTotals(
    lines.map(({ product, qty }) => ({ price: product.price, qty })),
    { percentOff: promo?.percent },
  );
  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
      <div className="walled pt-6">
        <CartLines lines={lines} />
      </div>
      <aside aria-label="Order summary" className="grid gap-5 bg-plaster p-5 sm:p-7 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">Order summary</h2>
        <FreeShippingBar remaining={totals.untilFreeShipping} total={FREE_SHIPPING_FROM} />
        <PromoField />
        <TotalRows totals={totals} />
        <Link href="/checkout" className="btn btn-solid min-h-12">
          Go to checkout
        </Link>
        <Link href="/shop" className="link text-center text-[0.9375rem]">
          Keep shopping
        </Link>
      </aside>
    </div>
  );
}
