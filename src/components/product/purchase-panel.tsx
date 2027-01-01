"use client";

import { useState } from "react";
import { AddToCartButton, BuyNowButton, WishButton } from "@/components/shop/buy-buttons";
import { Price } from "@/components/ui/price";
import { Quantity } from "@/components/ui/quantity";
import { LOW_STOCK, type Product } from "@/lib/catalog";
import { cx, formatTag } from "@/lib/format";
import { FREE_SHIPPING_FROM } from "@/lib/pricing";
import { maxQty } from "@/lib/store";

const promises = [
  `Standard shipping is free from ${formatTag(FREE_SHIPPING_FROM)}`,
  "Send it back within 30 days, on us",
  "2-year warranty",
];

export function PurchasePanel({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const [option, setOption] = useState(product.option?.values[0]);
  const low = product.stock < LOW_STOCK;
  const soldOut = product.stock === 0;

  return (
    <div className="mt-6">
      <Price product={product} className="text-3xl font-semibold" />

      {product.option && (
        <fieldset className="mt-6">
          <legend className="mb-2 font-semibold">
            {product.option.label}: <span className="font-normal">{option}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.option.values.map((value) => (
              <label
                key={value}
                className={cx(
                  "door grid min-h-11 cursor-pointer place-items-center border px-4 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-wall",
                  option === value ? "border-wall bg-lamp" : "border-edge hover:bg-glow",
                )}
              >
                <input
                  type="radio"
                  name="option"
                  value={value}
                  checked={option === value}
                  onChange={() => setOption(value)}
                  className="sr-only"
                />
                {value}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex gap-3">
        {!soldOut && <Quantity value={qty} max={maxQty(product)} onChange={setQty} label="Quantity" />}
        <AddToCartButton product={product} qty={qty} option={option} className="btn-solid min-h-13 flex-1 text-base" />
      </div>
      <p className={cx("mt-3", low ? "font-medium text-rust" : "text-muted")}>
        {soldOut ? "Sold out for now" : low ? `Only ${product.stock} left` : "In stock, leaves within one business day"}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6">
        <WishButton product={product} />
        <BuyNowButton product={product} qty={qty} option={option} className="px-0 text-base font-medium underline-offset-4 hover:underline" />
      </div>

      <ul className="mt-6 grid gap-1.5 border-t border-line pt-5 text-muted">
        {promises.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>

      {/* Stays within thumb reach on small screens. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t-6 border-wall bg-page px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <Price product={product} className="flex-col text-lg font-semibold leading-tight" />
        <AddToCartButton product={product} qty={qty} option={option} className="btn-solid min-h-12 flex-1" />
      </div>
    </div>
  );
}
