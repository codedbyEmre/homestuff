"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { Quantity } from "@/components/ui/quantity";
import { formatPrice } from "@/lib/format";
import { maxQty, removeLine, restoreLine, setQty, showToast, type CartLine } from "@/lib/store";

export function CartLines({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="divide-y divide-line">
      {lines.map((line) => {
        const { key, product, option, qty } = line;
        const max = maxQty(product);
        return (
          <li key={key} className="flex gap-4 py-4 first:pt-0">
            <Link
              href={`/products/${product.slug}`}
              className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-stone"
              tabIndex={-1}
              aria-hidden="true"
            >
              <Photo name={product.photo} focus={product.focus} zoom={product.zoom} ratio="1:1" alt="" sizes="96px" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/products/${product.slug}`} className="font-semibold leading-snug hover:underline">
                    {product.name}
                  </Link>
                  {option && (
                    <p className="text-sm text-muted">
                      {product.option?.label}: {option}
                    </p>
                  )}
                </div>
                <p className="font-semibold tabular-nums">{formatPrice(product.price * qty)}</p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-2">
                <Quantity
                  compact
                  value={qty}
                  max={max}
                  onChange={(value) => setQty(key, value)}
                  label={`Quantity of ${product.name}`}
                />
                <button
                  type="button"
                  className="icon-btn -mr-2.5 text-muted"
                  aria-label={`Remove ${product.name}`}
                  onClick={() => {
                    removeLine(key);
                    showToast(`${product.name} removed`, { label: "Undo", run: () => restoreLine(line) });
                  }}
                >
                  <Trash2 className="size-[1.125rem]" aria-hidden="true" />
                </button>
              </div>
              {qty > max ? (
                <p className="mt-1 text-sm text-rust">
                  {max === 0 ? "Sold out. Remove it to check out." : `Only ${max} left. Lower the quantity.`}
                </p>
              ) : (
                qty === max && <p className="mt-1 text-sm text-muted">{max} is the most we can send per order.</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function EmptyCart() {
  return (
    <div className="py-14 text-center">
      <h2 className="text-2xl font-bold">Your cart is empty</h2>
      <p className="mx-auto mt-2 max-w-[36ch] text-muted">Add something you like and it will wait for you here.</p>
      <Link href="/shop" className="btn btn-solid mt-5">
        Shop All Products
      </Link>
    </div>
  );
}

export function FreeShippingBar({ remaining, total }: { remaining: number; total: number }) {
  const share = remaining === 0 ? 100 : Math.round((1 - remaining / total) * 100);
  return (
    <div className="rounded-2xl bg-leaf-soft px-4 py-3 text-[0.9375rem]">
      <p>
        {remaining === 0 ? (
          "Standard shipping is free on this order."
        ) : (
          <>
            Add <strong>{formatPrice(remaining)}</strong> more for free shipping.
          </>
        )}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
        <div className="h-full rounded-full bg-forest transition-[width] duration-300" style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}
