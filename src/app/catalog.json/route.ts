import { getSummaries } from "@/lib/catalog-server";

/** The full product list for the browser. See src/lib/catalog-client.ts for who needs it. */
export async function GET() {
  // The server keeps this list ready. A browser must ask each time, or it could show old prices for days.
  return Response.json(await getSummaries(), { headers: { "cache-control": "no-cache" } });
}
