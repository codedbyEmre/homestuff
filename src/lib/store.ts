"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { OrderView, PromoView } from "@/lib/api-types";
import type { Product } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-client";
import { dropDraft } from "@/lib/checkout";
import { createStore, isObject } from "@/lib/create-store";

/* Cart */

export type CartItem = { slug: string; option?: string; qty: number };
export type CartLine = CartItem & { key: string; product: Product };

export const MAX_QTY = 10;

const isCart = (value: unknown): value is CartItem[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      isObject(item) &&
      typeof item.slug === "string" &&
      Number.isInteger(item.qty) &&
      (item.qty as number) > 0,
  );

export const cart = createStore<CartItem[]>([], "homestuff:cart", isCart);

export const lineKey = (item: Pick<CartItem, "slug" | "option">) => `${item.slug}|${item.option ?? ""}`;
export const maxQty = (product: Product) => Math.min(MAX_QTY, product.stock);

/** The lines stay empty until the status is "ready". */
export function useCart() {
  const items = cart.use();
  const { catalog, status } = useCatalog(items.length > 0);
  return useMemo(() => {
    const lines: CartLine[] = items.flatMap((item) => {
      const product = catalog?.products.find(({ slug }) => slug === item.slug);
      return product ? [{ ...item, key: lineKey(item), product }] : [];
    });
    // The number on the cart button does not wait for the products.
    const count = (catalog ? lines : items).reduce((sum, { qty }) => sum + qty, 0);
    return { lines, count, status: items.length === 0 ? "ready" : status };
  }, [items, catalog, status]);
}

export function addToCart(product: Product, qty = 1, option = product.option?.values[0]) {
  const item: CartItem = { slug: product.slug, qty, ...(option ? { option } : {}) };
  const key = lineKey(item);
  cart.set((items) => {
    const existing = items.find((other) => lineKey(other) === key);
    if (!existing) return [...items, { ...item, qty: Math.min(qty, maxQty(product)) }];
    return items.map((other) =>
      other === existing ? { ...other, qty: Math.min(other.qty + qty, maxQty(product)) } : other,
    );
  });
}

export const setQty = (key: string, qty: number) =>
  cart.set((items) => items.map((item) => (lineKey(item) === key ? { ...item, qty } : item)));

export const removeLine = (key: string) =>
  cart.set((items) => items.filter((item) => lineKey(item) !== key));

export const restoreLine = ({ slug, option, qty }: CartItem) =>
  cart.set((items) => [...items, { slug, qty, ...(option ? { option } : {}) }]);

export const clearCart = () => cart.set(() => []);

/* Promo code */

const promo = createStore<PromoView | null>(
  null,
  "homestuff:promo",
  (value): value is PromoView =>
    isObject(value) && typeof value.code === "string" && typeof value.percent === "number",
);

export const usePromo = promo.use;
export const setPromo = (value: PromoView | null) => promo.set(() => value);

/* Wishlist */

export const wishlist = createStore<string[]>(
  [],
  "homestuff:wishlist",
  (value): value is string[] =>
    Array.isArray(value) && value.every((slug) => typeof slug === "string"),
);

export const useWishlist = wishlist.use;

export function useIsWished(slug: string) {
  return wishlist.use().includes(slug);
}

export const toggleWish = (slug: string) =>
  wishlist.set((slugs) =>
    slugs.includes(slug) ? slugs.filter((other) => other !== slug) : [slug, ...slugs],
  );

/* Orders placed in this browser. Guests have no account to look them up in. */

const isOrders = (value: unknown): value is OrderView[] =>
  Array.isArray(value) &&
  value.every(
    (order) =>
      isObject(order) &&
      typeof order.number === "string" &&
      Array.isArray(order.items) &&
      isObject(order.address) &&
      isObject(order.totals),
  );

const orders = createStore<OrderView[]>([], "homestuff:orders", isOrders);

export const useOrders = orders.use;
export const saveOrder = (order: OrderView) =>
  orders.set((list) => [order, ...list.filter(({ number }) => number !== order.number)]);

/** The id of an order whose card payment is under way, so this browser can ask how it ended. */
export const pendingPayment = createStore<string | null>(
  null,
  "homestuff:payment",
  (value): value is string => typeof value === "string",
);

/** Leaves nothing of a customer behind on a shared computer. */
export function forgetEverything() {
  cart.set(() => []);
  wishlist.set(() => []);
  promo.set(() => null);
  orders.set(() => []);
  pendingPayment.set(() => null);
  dropDraft();
}

/* Open panels and messages. These last only for the current visit. */

export type Panel = "cart" | "search" | "menu" | "filters" | null;

const panel = createStore<Panel>(null);
export const openPanel = (name: Panel) => {
  // A message from the page behind would cover the panel, or point to what is already open.
  toast.set(() => null);
  panel.set(() => name);
};
export const closePanel = () => panel.set(() => null);

export function usePanel(name: Exclude<Panel, null>) {
  const open = panel.use() === name;
  const close = useCallback(() => panel.set((current) => (current === name ? null : current)), [name]);
  return { open, close };
}

export type ToastAction = { label: string; href?: string; run?: () => void };
export type ToastMessage = { id: number; text: string; action?: ToastAction };

const toast = createStore<ToastMessage | null>(null);
let toastId = 0;

export const useToast = toast.use;
export const showToast = (text: string, action?: ToastAction) => {
  toastId += 1;
  const id = toastId;
  toast.set(() => ({ id, text, action }));
};
export const dismissToast = (id: number) =>
  toast.set((current) => (current?.id === id ? null : current));

/** False on the server and during hydration, true afterwards. */
const noSubscription = () => () => {};
export const useHydrated = () =>
  useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
