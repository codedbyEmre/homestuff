import "server-only";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { apiUrl } from "@/lib/api-url";
import { LOW_STOCK, type Catalog, type Product, type ProductDetails } from "@/lib/catalog";

const CATALOG_TAG = "catalog";

/** The products an empty database is filled with. */
const seed = async (): Promise<unknown> =>
  (await import("../../api/HomeStuff.Api/Data/Seed/catalog.json")).default;

async function read(): Promise<unknown> {
  // An image can be built where no API runs. Its pages start from the seed, and pick up the real
  // products within a minute of going live.
  if (!process.env.API_URL && process.env.NEXT_PHASE === "phase-production-build") return seed();

  const url = `${apiUrl()}/api/catalog`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch (cause) {
    const message = `The HomeStuff API does not answer at ${url}. The README says how to start it.`;
    if (process.env.NODE_ENV !== "development") throw new Error(message, { cause });
    console.warn(`${message} Until then you see the seed products, and cannot sign in or order.`);
    return seed();
  }
  if (!response.ok) throw new Error(`The HomeStuff API answered ${response.status} at ${url}.`);
  return response.json();
}

async function load(): Promise<Catalog<ProductDetails>> {
  const { categories, products } = (await read()) as Catalog<ProductDetails>;
  return {
    categories,
    products: products.map((product) => ({ ...product, stock: Math.min(product.stock, LOW_STOCK) })),
  };
}

// Below 5 minutes of "stale", Next.js leaves this out of the part of a page it loads ahead of a click.
const aMinute = { stale: 60 * 5, revalidate: 60, expire: 60 * 60 * 24 * 7 };

/** All products with every detail. The server keeps them for a minute, or until an order changes what they show. */
export async function getCatalog(): Promise<Catalog<ProductDetails>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife(aMinute);
  return load();
}

/** Kept apart from the products, so that pages without any stay as they are when a product changes. */
export async function getCategories() {
  "use cache";
  cacheLife(aMinute);
  return (await load()).categories;
}

/**
 * For after an order or a payment. Pages are only built again if something they show is different now, such as
 * a product that is running low. Most of the time nothing is.
 */
export async function refreshCatalog() {
  try {
    const [shown, current] = await Promise.all([getCatalog(), load()]);
    if (JSON.stringify(shown) !== JSON.stringify(current)) revalidateTag(CATALOG_TAG, { expire: 0 });
  } catch (error) {
    // The order itself is fine, and the pages catch up within a minute.
    console.error("The products could not be compared after an order.", error);
  }
}

/** Drops what only the product page shows, so other pages stay small. */
export function toSummary({ specs, morePhotos, ...product }: ProductDetails): Product {
  void specs;
  void morePhotos;
  return product;
}

export async function getSummaries(): Promise<Catalog> {
  const { categories, products } = await getCatalog();
  return { categories, products: products.map(toSummary) };
}

export const getProductSummaries = async () => (await getSummaries()).products;
