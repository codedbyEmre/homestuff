"use client";

import Link from "next/link";
import { CartLines, EmptyCart, FreeShippingBar } from "@/components/checkout/cart-lines";
import { CatalogNotice } from "@/components/shop/catalog-notice";
import { Sheet } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/format";
import { computeTotals, FREE_SHIPPING_FROM } from "@/lib/pricing";
import { useCart, usePanel, usePromo } from "@/lib/store";

export function CartDrawer() {
  const { open, close } = usePanel("cart");
  const { lines, count, status } = useCart();
  const promo = usePromo();
  const totals = computeTotals(
    lines.map(({ product, qty }) => ({ price: product.price, qty })),
    { percentOff: promo?.percent },
  );

  return (
    <Sheet open={open} onClose={close} side="right" title={count ? `Your cart (${count})` : "Your cart"}>
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {status !== "ready" ? (
          <CatalogNotice status={status} />
        ) : lines.length === 0 ? (
          <EmptyCart />
        ) : (
          <CartLines lines={lines} />
        )}
      </div>
      {lines.length > 0 && (
        <div className="border-t border-line px-6 pb-6 pt-5">
          <FreeShippingBar remaining={totals.untilFreeShipping} total={FREE_SHIPPING_FROM} />
          <p className="mt-4 flex justify-between text-lg font-bold tabular-nums">
            <span>Subtotal</span>
            <span>{formatPrice(totals.subtotal)}</span>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link href="/cart" className="btn btn-line">
              View cart
            </Link>
            <Link href="/checkout" className="btn btn-solid">
              Checkout
            </Link>
          </div>
        </div>
      )}
    </Sheet>
  );
}
