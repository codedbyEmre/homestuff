import { apiUrl } from "@/lib/api-url";
import { refreshCatalog } from "@/lib/catalog-server";

const toConfirmation = () => new Response(null, { status: 303, headers: { location: "/checkout/confirmation" } });

/**
 * iyzico sends the customer back here with a form post. It only says which payment ended. The API asks
 * iyzico itself how it ended, so a made-up post changes nothing.
 */
export async function POST(request: Request) {
  const token = (await request.formData().catch(() => null))?.get("token");
  if (typeof token === "string") {
    const visitor = request.headers.get("x-forwarded-for");
    try {
      await fetch(new URL("/api/payments/return", apiUrl()), {
        method: "POST",
        headers: { "content-type": "application/json", ...(visitor && { "x-forwarded-for": visitor }) },
        body: JSON.stringify({ token }),
        cache: "no-store",
      });
    } catch (error) {
      // The confirmation page asks again, and so does the API every few minutes.
      console.error("The HomeStuff API could not be told that a customer returned from iyzico.", error);
    }
    // An unpaid order puts its products back in stock.
    await refreshCatalog();
  }
  return toConfirmation();
}

/** For someone who reloads the address or opens it from the history. */
export const GET = toConfirmation;
