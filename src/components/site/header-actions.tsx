"use client";

import { Heart, Menu, Search, ShoppingCart, User } from "lucide-react";
import Link from "next/link";
import { useAccountLink } from "@/lib/account";
import { cx } from "@/lib/format";
import { openPanel, useCart, useWishlist } from "@/lib/store";

function Badge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-forest px-1 text-[0.6875rem] font-bold text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function HeaderActions() {
  const { count } = useCart();
  const wished = useWishlist().length;
  const accountLink = useAccountLink();
  const button = "icon-btn bg-panel shadow-[0_1px_3px_rgb(40_44_32/0.08)]";
  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5">
      <button type="button" className={button} onClick={() => openPanel("search")} aria-label="Search">
        <Search className="size-5" aria-hidden="true" />
      </button>
      <Link
        href="/wishlist"
        className={cx(button, "max-sm:hidden")}
        aria-label={wished ? `Wishlist, ${wished} saved` : "Wishlist"}
      >
        <Heart className="size-5" aria-hidden="true" />
        <Badge count={wished} />
      </Link>
      <button
        type="button"
        className={button}
        onClick={() => openPanel("cart")}
        aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"}
      >
        <ShoppingCart className="size-5" aria-hidden="true" />
        <Badge count={count} />
      </button>
      <Link href={accountLink.href} className={cx(button, "max-sm:hidden")} aria-label={accountLink.name}>
        <User className="size-5" aria-hidden="true" />
      </Link>
      <button
        type="button"
        className={cx(button, "lg:hidden")}
        onClick={() => openPanel("menu")}
        aria-label="Menu"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
