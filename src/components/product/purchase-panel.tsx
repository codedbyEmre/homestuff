"use client";

import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useState } from "react";
import { AddToCartButton, BuyNowButton, WishButton } from "@/components/shop/buy-buttons";
import { percentOff, Price } from "@/components/ui/price";
import { Quantity } from "@/components/ui/quantity";
import { LOW_STOCK, type Product } from "@/lib/catalog";
import { cx, formatPrice } from "@/lib/format";
import { FREE_SHIPPING_FROM } from "@/lib/pricing";
import { maxQty } from "@/lib/store";

const promises = [
  { icon: Truck, text: `Free standard shipping from ${formatPrice(FREE_SHIPPING_FROM).replace(".00", "")}` },
  { icon: RotateCcw, text: "Returns within 30 days, on us" },
  { icon: ShieldCheck, text: "2-year warranty" },
];

export function PurchasePanel({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const [option, setOption] = useState(product.option?.values[0]);
  const off = percentOff(product);
  const low = product.stock < LOW_STOCK;
  const soldOut = product.stock === 0;

  return (
    <div>
      <div className="flex items-center gap-3">
        <Price product={product} className="text-3xl" />
        {off > 0 && <span className="rounded-full bg-leaf px-3 py-1 text-sm font-semibold">{off}% off</span>}
      </div>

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
                  "grid min-h-11 cursor-pointer place-items-center rounded-full border px-4.5 text-[0.9375rem] font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest",
                  option === value ? "border-forest bg-leaf" : "border-[#c9c7bf] bg-white hover:border-forest",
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

      <p className={cx("mt-6 flex items-center gap-2 text-[0.9375rem]", low && "text-rust")}>
        <span className={cx("size-2 rounded-full", low ? "bg-rust" : "bg-forest")} aria-hidden="true" />
        {soldOut ? "Sold out for now" : low ? `Only ${product.stock} left` : "In stock, ships within one business day"}
      </p>

      <div className="mt-4 flex items-center gap-3">
        {!soldOut && <Quantity value={qty} max={maxQty(product)} onChange={setQty} label="Quantity" />}
        <WishButton product={product} className="size-12 border border-[#c9c7bf] bg-white" />
      </div>
      <div className="mt-4 grid auto-cols-fr grid-flow-col gap-3">
        <AddToCartButton product={product} qty={qty} option={option} className="btn-line min-h-13" />
        <BuyNowButton product={product} qty={qty} option={option} className="min-h-13" />
      </div>

      <ul className="mt-7 grid gap-2.5 border-t border-line pt-6 text-[0.9375rem]">
        {promises.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <Icon className="size-5 text-forest" strokeWidth={1.7} aria-hidden="true" />
            {text}
          </li>
        ))}
      </ul>

      {/* Stays within thumb reach on small screens. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-panel px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <Price product={product} className="flex-col text-lg leading-tight" />
        <AddToCartButton product={product} qty={qty} option={option} className="btn-solid min-h-12 flex-1" />
      </div>
    </div>
  );
}
