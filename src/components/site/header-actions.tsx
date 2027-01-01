"use client";

import { Bookmark, Menu, Search, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { useAccountLink } from "@/lib/account";
import { cx } from "@/lib/format";
import { openPanel, useCart, useWishlist } from "@/lib/store";

export function HeaderActions() {
  const { count } = useCart();
  const wished = useWishlist().length;
  const accountLink = useAccountLink();
  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      <button type="button" className="icon-btn" onClick={() => openPanel("search")} aria-label="Search">
        <Search className="size-[1.375rem]" strokeWidth={1.9} aria-hidden="true" />
      </button>
      <Link href="/wishlist" className="icon-btn max-sm:hidden" aria-label={wished ? `Saved, ${wished} things` : "Saved"}>
        <Bookmark className={cx("size-[1.375rem]", wished > 0 && "fill-lamp")} strokeWidth={1.9} aria-hidden="true" />
      </Link>
      <Link href={accountLink.href} className="icon-btn max-sm:hidden" aria-label={accountLink.name}>
        <User className="size-[1.375rem]" strokeWidth={1.9} aria-hidden="true" />
      </Link>
      <button
        type="button"
        className={cx(
          "door ml-1 inline-flex h-11 items-center gap-2 px-3 font-semibold tabular-nums transition-colors",
          count ? "bg-lamp hover:bg-glow" : "hover:bg-glow",
        )}
        onClick={() => openPanel("cart")}
        aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"}
      >
        <ShoppingBag className="size-[1.375rem]" strokeWidth={1.9} aria-hidden="true" />
        {count > 0 && <span aria-hidden="true">{count > 99 ? "99+" : count}</span>}
      </button>
      <button type="button" className="icon-btn lg:hidden" onClick={() => openPanel("menu")} aria-label="Menu">
        <Menu className="size-6" strokeWidth={1.9} aria-hidden="true" />
      </button>
    </div>
  );
}
