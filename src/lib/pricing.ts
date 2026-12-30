import type { ShippingMethod } from "@/lib/api-types";

/**
 * Shows what an order will cost. The API has the final word (api/HomeStuff.Api/Checkout/Pricing.cs)
 * and refuses an order whose total differs, so a change here belongs there too.
 */

export const WELCOME_PERCENT = 10;
export const FREE_SHIPPING_FROM = 50;

export const shippingMethods: { id: ShippingMethod; name: string; time: string; price: number }[] = [
  { id: "standard", name: "Standard", time: "3 to 5 business days", price: 5.9 },
  { id: "express", name: "Express", time: "Next business day", price: 12.9 },
];

const toCents = (value: number) => Math.round(value * 100);

/** Adds up in cents, so totals never pick up rounding noise. */
export function computeTotals(
  lines: { price: number; qty: number }[],
  { percentOff = 0, shipping = "standard" }: { percentOff?: number; shipping?: ShippingMethod },
) {
  const subtotal = lines.reduce((sum, line) => sum + toCents(line.price) * line.qty, 0);
  const discount = Math.round((subtotal * percentOff) / 100);
  const method = shippingMethods.find(({ id }) => id === shipping)!;
  const isFree = method.id === "standard" && subtotal - discount >= toCents(FREE_SHIPPING_FROM);
  const shippingCost = lines.length === 0 || isFree ? 0 : toCents(method.price);
  return {
    subtotal: subtotal / 100,
    discount: discount / 100,
    shipping: shippingCost / 100,
    total: (subtotal - discount + shippingCost) / 100,
    untilFreeShipping: Math.max(0, toCents(FREE_SHIPPING_FROM) - (subtotal - discount)) / 100,
  };
}
