import type { CategoryView, ProductView } from "@/lib/api-types";
import type { PhotoId } from "@/lib/photo";

export type Category = CategoryView;

/** Everything known about a product. Only its own page needs this much. */
export type ProductDetails = Omit<ProductView, "photo" | "morePhotos" | "focus"> & {
  photo: PhotoId;
  morePhotos: PhotoId[];
  focus: [number, number] | null;
};

/** What cards, search, filters and the cart need. */
export type Product = Omit<ProductDetails, "specs" | "morePhotos">;

export type Catalog<P extends Product = Product> = { categories: Category[]; products: P[] };

/**
 * With fewer than this left, the product page says how many. Above it nobody sees the number, so the shop does
 * not keep it either: a stock of 15 means 15 or more. That way most orders leave every page as it was.
 */
export const LOW_STOCK = 15;

/** How many products the shop shows at once. */
export const PAGE_SIZE = 12;

export const tags = [
  { id: "new", name: "Just in" },
  { id: "sale", name: "Reduced" },
] as const;

export const sorts = [
  { id: "featured", name: "Featured" },
  { id: "price-asc", name: "Price: low to high" },
  { id: "price-desc", name: "Price: high to low" },
  { id: "name", name: "Name: A to Z" },
] as const;

export const priceBands = [
  { id: "under-25", name: "Under $25", min: 0, max: 25 },
  { id: "25-50", name: "$25 to $50", min: 25, max: 50 },
  { id: "50-100", name: "$50 to $100", min: 50, max: 100 },
  { id: "over-100", name: "Over $100", min: 100, max: Infinity },
] as const;

export type TagId = (typeof tags)[number]["id"];
export type SortId = (typeof sorts)[number]["id"];
export type PriceId = (typeof priceBands)[number]["id"];

export type Filters = {
  category?: string;
  tag?: TagId;
  q: string;
  sort: SortId;
  price?: PriceId;
  page: number;
};

export const defaultFilters: Filters = { q: "", sort: "featured", page: 1 };

/** Reads filters from the address bar and ignores anything it does not recognize. */
export function parseFilters(
  params: { get(name: string): string | null },
  categories: Category[],
): Filters {
  const pick = <T extends string>(name: string, options: readonly { id: T }[]) =>
    options.find((option) => option.id === params.get(name))?.id;
  const page = Number(params.get("page"));
  return {
    category: pick("room", categories),
    tag: pick("tag", tags),
    q: (params.get("q") ?? "").trim(),
    sort: pick("sort", sorts) ?? "featured",
    price: pick("price", priceBands),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Builds a link with some filters changed. Any change other than the page returns to page 1. */
export function filterHref(filters: Filters, change: Partial<Filters>) {
  const next = { ...filters, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("room", next.category);
  if (next.tag) params.set("tag", next.tag);
  if (next.price) params.set("price", next.price);
  if (next.sort !== "featured") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

export const categoryName = (categories: Category[], id: string) =>
  categories.find((category) => category.id === id)?.name ?? "";

export const isOnSale = (product: Product) => product.compareAt !== null;

const inTag: Record<TagId, (product: Product) => boolean> = {
  new: (product) => product.isNew,
  sale: isOnSale,
};

export function searchProducts({ categories, products }: Catalog, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return products;
  return products
    .map((product) => {
      const name = product.name.toLowerCase();
      const category = categoryName(categories, product.category);
      const rest = `${category} ${product.blurb} ${product.features.join(" ")}`.toLowerCase();
      const matches = words.every((word) => name.includes(word) || rest.includes(word));
      const score = words.filter((word) => name.includes(word)).length;
      return { product, matches, score };
    })
    .filter(({ matches }) => matches)
    .sort((a, b) => b.score - a.score)
    .map(({ product }) => product);
}

const sorters: Record<Exclude<SortId, "featured">, (a: Product, b: Product) => number> = {
  "price-asc": (a, b) => a.price - b.price,
  "price-desc": (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

export function filterProducts(catalog: Catalog, filters: Filters): Product[] {
  const band = priceBands.find(({ id }) => id === filters.price);
  const found = searchProducts(catalog, filters.q).filter(
    (product) =>
      (!filters.category || product.category === filters.category) &&
      (!filters.tag || inTag[filters.tag](product)) &&
      (!band || (product.price >= band.min && product.price < band.max)),
  );
  return filters.sort === "featured" ? found : found.toSorted(sorters[filters.sort]);
}

export function paginate<T>(items: T[], page: number, perPage: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(page, pageCount);
  return { pageCount, current, items: items.slice((current - 1) * perPage, current * perPage) };
}

/** Page numbers with gaps: 1 2 3 … 8. */
export function pageList(current: number, count: number): (number | "gap")[] {
  if (count <= 6) return Array.from({ length: count }, (_, index) => index + 1);
  const shown = new Set([1, count, current - 1, current, current + 1]);
  if (current <= 3) [2, 3].forEach((page) => shown.add(page));
  if (current >= count - 2) [count - 2, count - 1].forEach((page) => shown.add(page));
  const pages = [...shown].filter((page) => page >= 1 && page <= count).sort((a, b) => a - b);
  return pages.flatMap((page, index) => {
    const previous = pages[index - 1];
    return previous && page - previous > 1 ? ["gap" as const, page] : [page];
  });
}

/** The products in the order asked for. Ones that are no longer sold are left out. */
export const getProducts = (products: Product[], slugs: string[]) =>
  slugs.flatMap((slug) => products.find((product) => product.slug === slug) ?? []);

/** Other products from the same room. */
export const roommates = (products: Product[], product: Product, count = 4) =>
  products.filter(({ slug, category }) => category === product.category && slug !== product.slug).slice(0, count);

/** How many products there are in every room. */
export function countByCategory(products: Product[]) {
  const counts: Record<string, number> = {};
  for (const { category } of products) counts[category] = (counts[category] ?? 0) + 1;
  return counts;
}
