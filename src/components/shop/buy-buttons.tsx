"use client";

import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/catalog";
import { cx } from "@/lib/format";
import { addToCart, cart, openPanel, showToast, toggleWish, useIsWished } from "@/lib/store";

type Props = { product: Product; className?: string; qty?: number; option?: string };

export function AddToCartButton({ product, className, qty, option }: Props) {
  if (product.stock === 0) {
    return (
      <button type="button" className={cx("btn", className)} disabled>
        Sold Out
      </button>
    );
  }
  return (
    <button
      type="button"
      className={cx("btn", className)}
      aria-label={`Add to Cart: ${product.name}`}
      onClick={() => {
        addToCart(product, qty, option);
        showToast(`${product.name} added`, { label: "View Cart", run: () => openPanel("cart") });
      }}
    >
      Add to Cart
    </button>
  );
}

/** Goes straight to checkout. A product already in the cart is not added twice. */
export function BuyNowButton({ product, className, qty, option }: Props) {
  const router = useRouter();
  if (product.stock === 0) return null;
  return (
    <button
      type="button"
      className={cx("btn btn-solid", className)}
      aria-label={`Buy Now: ${product.name}`}
      onClick={() => {
        const wanted = option ?? product.option?.values[0];
        const inCart = cart.get().some((item) => item.slug === product.slug && item.option === wanted);
        if (!inCart) addToCart(product, qty, option);
        router.push("/checkout");
      }}
    >
      Buy Now
    </button>
  );
}

export function WishButton({ product, className }: { product: Product; className?: string }) {
  const wished = useIsWished(product.slug);
  return (
    <button
      type="button"
      aria-pressed={wished}
      aria-label={`Save ${product.name} to wishlist`}
      className={cx("icon-btn", className)}
      onClick={() => {
        toggleWish(product.slug);
        if (wished) showToast("Removed from wishlist", { label: "Undo", run: () => toggleWish(product.slug) });
        else showToast("Saved to wishlist", { label: "View", href: "/wishlist" });
      }}
    >
      <Heart
        className={cx("size-[1.375rem] transition-colors", wished && "fill-forest text-forest")}
        aria-hidden="true"
      />
    </button>
  );
}
