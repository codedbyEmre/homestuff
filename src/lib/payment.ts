"use client";

import { api, ApiError } from "@/lib/api";
import type { OrderView } from "@/lib/api-types";
import { dropDraft } from "@/lib/checkout";
import { clearCart, pendingPayment, saveOrder, setPromo } from "@/lib/store";

const ask = async (action: "check" | "abandon", requestId: string) => {
  try {
    return await api<OrderView>(`/payments/${action}`, { method: "POST", body: { requestId } });
  } catch (error) {
    // The order was refused before it was saved, so there is nothing to pay.
    if (error instanceof ApiError && error.code === "404") return null;
    throw error;
  }
};

export const checkPayment = (requestId: string) => ask("check", requestId);

/**
 * Ends a card payment that this browser started earlier, so that it no longer holds any stock.
 * If it went through after all, the order comes back as a placed one.
 */
export async function giveUpPayment() {
  const requestId = pendingPayment.get();
  if (!requestId) return null;
  const order = await ask("abandon", requestId);
  pendingPayment.set(() => null);
  return order;
}

export const isPlaced = ({ status }: OrderView) => status !== "awaitingPayment" && status !== "cancelled";

/** Everything the browser does once an order is certain. */
export function finishOrder(order: OrderView) {
  saveOrder(order);
  clearCart();
  setPromo(null);
  pendingPayment.set(() => null);
  dropDraft();
}
