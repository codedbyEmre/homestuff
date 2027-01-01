"use client";

import { Bookmark, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/catalog";
import { cx } from "@/lib/format";
import { addToCart, cart, openPanel, showToast, toggleWish, useIsWished } from "@/lib/store";

type Props = { product: Product; className?: string; qty?: number; option?: string };

function add({ product, qty, option }: Props) {
  addToCart(product, qty, option);
  showToast(`${product.name} added`, { label: "View cart", run: () => openPanel("cart") });
}

export function AddToCartButton({ product, className, qty, option }: Props) {
  if (product.stock === 0) {
    return (
      <button type="button" className={cx("btn", className)} disabled>
        Sold out
      </button>
    );
  }
  return (
    <button
      type="button"
      className={cx("btn", className)}
      aria-label={`Add to cart: ${product.name}`}
      onClick={() => add({ product, qty, option })}
    >
      Add to cart
    </button>
  );
}

/** The short way, for lists. */
export function AddIconButton({ product }: { product: Product }) {
  if (product.stock === 0) return <span className="shrink-0 py-0.5 text-sm text-muted">Sold out</span>;
  return (
    <button
      type="button"
      className="icon-btn relative z-10 shrink-0 border-2 border-wall hover:bg-lamp"
      aria-label={`Add to cart: ${product.name}`}
      onClick={() => add({ product })}
    >
      <Plus className="size-5" strokeWidth={2.25} aria-hidden="true" />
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
      className={cx("btn", className)}
      aria-label={`Check out with ${product.name}`}
      onClick={() => {
        const wanted = option ?? product.option?.values[0];
        const inCart = cart.get().some((item) => item.slug === product.slug && item.option === wanted);
        if (!inCart) addToCart(product, qty, option);
        router.push("/checkout");
      }}
    >
      Check out now
    </button>
  );
}

export function WishButton({ product, className }: { product: Product; className?: string }) {
  const wished = useIsWished(product.slug);
  return (
    <button
      type="button"
      aria-pressed={wished}
      aria-label={`Save ${product.name} for later`}
      className={cx("inline-flex min-h-11 items-center gap-2 font-medium underline-offset-4 hover:underline", className)}
      onClick={() => {
        toggleWish(product.slug);
        if (wished) showToast("Removed from saved", { label: "Undo", run: () => toggleWish(product.slug) });
        else showToast("Saved for later", { label: "View saved", href: "/wishlist" });
      }}
    >
      <Bookmark className={cx("size-5", wished && "fill-lamp")} strokeWidth={1.9} aria-hidden="true" />
      {wished ? "Saved" : "Save for later"}
    </button>
  );
}
