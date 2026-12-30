import "server-only";
import { connection } from "next/server";
import type { PaymentOptions } from "@/lib/api-types";
import { apiUrl } from "@/lib/api-url";

/** Asked on every visit to the checkout, because it depends on how the API is set up. */
export async function getPaymentOptions(): Promise<PaymentOptions> {
  await connection();
  try {
    const response = await fetch(new URL("/api/payments/options", apiUrl()), { cache: "no-store" });
    if (response.ok) return (await response.json()) as PaymentOptions;
  } catch {
    // The form still opens, and explains the problem when the order is sent.
  }
  return { card: false, cardTest: false };
}
