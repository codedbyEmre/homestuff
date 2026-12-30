"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, type FormEvent } from "react";
import { Sheet } from "@/components/ui/sheet";
import {
  categoryName,
  defaultFilters,
  filterHref,
  filterProducts,
  pageSize,
  paginate,
  parseFilters,
  priceBands,
  sorts,
  tags,
  type Category,
  type Filters,
  type Product,
  type SortId,
} from "@/lib/catalog";
import { useCatalog, type CatalogStatus } from "@/lib/catalog-client";
import { cx, plural } from "@/lib/format";
import { openPanel, usePanel } from "@/lib/store";
import { CatalogNotice } from "./catalog-notice";
import { CategoryChips, CategoryList, PriceAndRating } from "./filter-panel";
import { Pagination } from "./pagination";
import { ProductCard } from "./product-card";

type Props = {
  path: "/" | "/shop";
  title: string;
  /** The page's main heading on the shop page, a section heading on the home page. */
  heading: "h1" | "h2";
  categories: Category[];
  /** The first page without filters. It comes with the page, and the full list follows on its own. */
  first: Product[];
  total: number;
};

type ViewProps = Props & { filters: Filters; products?: Product[]; status: CatalogStatus };

/** The whole catalogue with search, filters, sorting and pages. All of it lives in the URL. */
export function ProductBrowser(props: Props) {
  return (
    <Suspense fallback={<BrowserView {...props} filters={defaultFilters} status="loading" />}>
      <BrowserFromUrl {...props} />
    </Suspense>
  );
}

function BrowserFromUrl(props: Props) {
  const filters = parseFilters(useSearchParams(), props.categories);
  const { catalog, status } = useCatalog(true);
  return <BrowserView {...props} filters={filters} products={catalog?.products} status={status} />;
}

function activeFilters(filters: Filters, categories: Category[]): { name: string; clear: Partial<Filters> }[] {
  const active: { name: string; clear: Partial<Filters> }[] = [];
  if (filters.q) active.push({ name: `“${filters.q}”`, clear: { q: "" } });
  if (filters.category) {
    active.push({ name: categoryName(categories, filters.category), clear: { category: undefined } });
  }
  if (filters.tag) {
    active.push({ name: tags.find(({ id }) => id === filters.tag)!.name, clear: { tag: undefined } });
  }
  if (filters.price) {
    active.push({
      name: priceBands.find(({ id }) => id === filters.price)!.name,
      clear: { price: undefined },
    });
  }
  if (filters.rating) {
    active.push({ name: `${filters.rating.toFixed(1)} and up`, clear: { rating: undefined } });
  }
  return active;
}

function BrowserView(props: ViewProps) {
  const { path, title, heading: Heading, categories, first, filters, products, status } = props;
  const router = useRouter();
  const top = useRef<HTMLElement>(null);
  const filterPanel = usePanel("filters");
  const full = path === "/shop";

  const size = pageSize[path];
  const total = products?.length ?? props.total;
  const found = products && filterProducts({ categories, products }, filters);
  // Without the full list only the first page can be shown, and only as long as nothing is filtered or sorted.
  const waiting = !found && filterHref(path, filters, { page: filters.page }) !== path;
  const count = found ? found.length : waiting ? undefined : total;
  const { items, pageCount, current } = found
    ? paginate(found, filters.page, size)
    : { items: first, pageCount: waiting ? 1 : Math.ceil(total / size), current: 1 };
  const active = activeFilters(filters, categories);
  const inCategory = filters.category
    ? products?.filter(({ category }) => category === filters.category).length
    : total;

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q")).trim();
    router.push(filterHref(path, filters, { q }), { scroll: false });
  }

  return (
    <section
      ref={top}
      id="products"
      aria-label={title}
      className="relative rounded-panel bg-panel px-4 pb-5 pt-6 sm:px-7 sm:pb-7"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <Heading className={cx("shrink-0 font-bold", full ? "text-3xl sm:text-4xl" : "text-2xl sm:text-[1.75rem]")}>
          {title}
        </Heading>
        <form
          role="search"
          onSubmit={search}
          className="flex w-full min-w-0 items-center rounded-full border border-line bg-white p-1 pl-4 focus-within:border-forest md:max-w-[27rem]"
        >
          <Search className="size-[1.125rem] shrink-0 text-muted" aria-hidden="true" />
          <input
            key={filters.q}
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search for products"
            aria-label="Search products"
            enterKeyHint="search"
            className="min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-[#6a6f65] max-sm:text-base"
          />
          <button type="submit" className="btn btn-solid min-h-10 px-5">
            Search
          </button>
        </form>
      </div>

      <div className="mt-6 lg:grid lg:grid-cols-[14rem_1fr] lg:gap-5 xl:grid-cols-[16.25rem_1fr] xl:gap-7">
        <aside aria-label="Filters" className="hidden border-r border-line pr-4 lg:block xl:pr-6">
          <h3 className="mb-3 text-xl font-bold">Categories</h3>
          <CategoryList path={path} filters={filters} categories={categories} count={inCategory} />
          {full && <PriceAndRating path={path} filters={filters} />}
        </aside>

        <div className="min-w-0">
          <div className="mb-4 lg:hidden">
            <CategoryChips path={path} filters={filters} categories={categories} />
          </div>

          {(full || active.length > 0) && (
            <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2.5">
              <p role="status" className="mr-1 font-medium">
                {count !== undefined ? plural(count, "product") : status === "failed" ? "Not loaded" : "Loading products"}
              </p>
              {active.map(({ name, clear }) => (
                <Link
                  key={name}
                  href={filterHref(path, filters, clear)}
                  scroll={false}
                  aria-label={`Remove filter ${name}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-leaf-soft pl-3.5 pr-2.5 text-sm font-medium hover:bg-leaf"
                >
                  {name}
                  <X className="size-4" aria-hidden="true" />
                </Link>
              ))}
              {active.length > 1 && (
                <Link href={path} scroll={false} className="link px-1 py-2 text-sm">
                  Clear all
                </Link>
              )}
              {full && (
                <div className="flex gap-2 max-sm:w-full sm:ml-auto">
                  <button
                    type="button"
                    className="btn btn-line btn-sm flex-1 lg:hidden"
                    onClick={() => openPanel("filters")}
                  >
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Filters
                  </button>
                  <select
                    aria-label="Sort by"
                    value={filters.sort}
                    onChange={(event) =>
                      router.push(filterHref(path, filters, { sort: event.target.value as SortId }), {
                        scroll: false,
                      })
                    }
                    className="btn-sm flex-1 rounded-full border border-[#c9c7bf] bg-panel select-arrow font-semibold"
                  >
                    {sorts.map(({ id, name }) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {waiting && status === "failed" ? (
            <CatalogNotice status={status} />
          ) : items.length > 0 ? (
            <ul
              // A new list instead of the same cards moving to other places.
              key={waiting ? "waiting" : "found"}
              inert={waiting}
              className={cx("grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:gap-5", waiting && "opacity-50")}
            >
              {items.map((product, index) => (
                <li key={product.slug}>
                  <ProductCard product={product} eager={full && index < 3} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-card bg-card px-6 py-16 text-center">
              <h3 className="text-xl font-bold">No products match</h3>
              <p className="mx-auto mt-2 max-w-[42ch] text-muted">
                Remove a filter or search for something broader, like “lamp” or “speaker”.
              </p>
              <Link href={path} scroll={false} className="btn btn-solid mt-5">
                Show All Products
              </Link>
            </div>
          )}

          <Pagination
            current={current}
            count={pageCount}
            href={(page) => filterHref(path, filters, { page })}
            onNavigate={() => top.current?.scrollIntoView()}
          />
        </div>
      </div>

      {full && (
        <Sheet open={filterPanel.open} onClose={filterPanel.close} side="left" title="Filters" keepOpenOnLink>
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <CategoryList path={path} filters={filters} categories={categories} count={inCategory} />
            <PriceAndRating path={path} filters={filters} />
          </div>
          <div className="border-t border-line p-4">
            <button type="button" className="btn btn-solid w-full" onClick={filterPanel.close}>
              Show {count === undefined ? "products" : plural(count, "product")}
            </button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
