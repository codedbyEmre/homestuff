"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, type FormEvent, type ReactNode } from "react";
import { MiniPlan } from "@/components/plan/mini-plan";
import { findRoom } from "@/data/rooms";
import {
  categoryName,
  defaultFilters,
  filterHref,
  filterProducts,
  PAGE_SIZE,
  paginate,
  parseFilters,
  priceBands,
  sorts,
  tags,
  type Category,
  type Filters,
  type PriceId,
  type Product,
  type SortId,
} from "@/lib/catalog";
import { useCatalog, type CatalogStatus } from "@/lib/catalog-client";
import { cx, plural } from "@/lib/format";
import { CatalogNotice } from "./catalog-notice";
import { Pagination } from "./pagination";
import { ProductCard } from "./product-card";

type Props = {
  categories: Category[];
  /** The first page without filters. It comes with the page, and the full list follows on its own. */
  first: Product[];
  total: number;
};

type ViewProps = Props & { filters: Filters; products?: Product[]; status: CatalogStatus };

/** Everything in the shop, room by room, with search, filters, sorting and pages. All of it lives in the URL. */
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

function BrowserView({ categories, first, filters, products, status, ...props }: ViewProps) {
  const router = useRouter();
  const top = useRef<HTMLElement>(null);

  const total = products?.length ?? props.total;
  const found = products && filterProducts({ categories, products }, filters);
  // Without the full list only the first page can be shown, and only as long as nothing is filtered or sorted.
  const waiting = !found && filterHref(filters, { page: filters.page }) !== "/shop";
  const count = found ? found.length : waiting ? undefined : total;
  const { items, pageCount, current } = found
    ? paginate(found, filters.page, PAGE_SIZE)
    : { items: first, pageCount: waiting ? 1 : Math.ceil(total / PAGE_SIZE), current: 1 };

  const room = findRoom(filters.category);
  const title = filters.q
    ? `“${filters.q}”`
    : filters.category
      ? categoryName(categories, filters.category)
      : "All rooms";
  const narrowed = Boolean(filters.q || filters.tag || filters.price);
  const go = (change: Partial<Filters>) => router.push(filterHref(filters, change), { scroll: false });

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    go({ q: String(new FormData(event.currentTarget).get("q")).trim() });
  }

  return (
    <section ref={top} aria-label="Products" className="shell scroll-mt-24">
      <div className="grid gap-x-12 gap-y-7 pb-8 pt-8 lg:grid-cols-[1fr_27rem] lg:items-end lg:pb-12 lg:pt-12">
        <div>
          <h1 className="text-5xl font-bold leading-[0.98] tracking-[-0.035em] sm:text-7xl xl:text-8xl">{title}</h1>
          <p className="mt-4 max-w-[46ch] text-lg text-muted">
            {room && !filters.q ? room.line : "Pick a room on the plan, or look through the whole flat at once."}
          </p>
        </div>
        <nav aria-label="Rooms" className="max-sm:-order-1 max-lg:max-w-[27rem]">
          <MiniPlan
            lit={filters.category}
            href={(id) => filterHref(filters, { category: filters.category === id ? undefined : id })}
          />
        </nav>
      </div>

      <div className="walled flex flex-wrap items-center gap-x-2 gap-y-2.5 py-4">
        <p role="status" className="mr-auto w-full font-semibold sm:w-auto">
          {count !== undefined ? plural(count, "thing") : status === "failed" ? "Not loaded" : "Loading"}
        </p>
        <form
          role="search"
          onSubmit={search}
          className="flex h-11 items-center border border-edge pl-3 focus-within:border-wall max-sm:w-full sm:w-52"
        >
          <input
            key={filters.q}
            type="search"
            name="q"
            defaultValue={filters.q}
            placeholder={room ? "Search this room" : "Search all rooms"}
            aria-label="Search products"
            enterKeyHint="search"
            className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted max-sm:text-base"
          />
          <button type="submit" className="grid size-10 place-items-center" aria-label="Search">
            <Search className="size-[1.125rem]" aria-hidden="true" />
          </button>
        </form>
        {tags.map(({ id, name }) => (
          <Link
            key={id}
            href={filterHref(filters, { tag: filters.tag === id ? undefined : id })}
            scroll={false}
            aria-current={filters.tag === id ? "true" : undefined}
            className={cx(
              "door inline-flex h-11 items-center border px-4 font-medium max-sm:w-[calc(50%-0.25rem)]",
              filters.tag === id ? "border-wall bg-lamp" : "border-edge hover:bg-glow",
            )}
          >
            {name}
          </Link>
        ))}
        <Choice label="Price" value={filters.price ?? ""} onChange={(id) => go({ price: (id || undefined) as PriceId })}>
          <option value="">Any price</option>
          {priceBands.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Choice>
        <Choice label="Sort by" value={filters.sort} onChange={(id) => go({ sort: id as SortId })}>
          {sorts.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Choice>
        {narrowed && (
          <Link
            href={filterHref(defaultFilters, { category: filters.category })}
            scroll={false}
            className="inline-flex h-11 items-center gap-1.5 px-2 font-medium underline-offset-4 hover:underline"
          >
            <X className="size-4" aria-hidden="true" />
            Clear
          </Link>
        )}
      </div>

      {waiting && status === "failed" ? (
        <CatalogNotice status={status} />
      ) : items.length > 0 ? (
        <ul
          // A new list instead of the same cards moving to other places.
          key={waiting ? "waiting" : "found"}
          inert={waiting}
          className={cx(
            "mt-2 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-11",
            waiting && "opacity-50",
          )}
        >
          {items.map((product, index) => (
            <li key={product.slug}>
              <ProductCard product={product} eager={index < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-plaster px-6 py-16 sm:px-12">
          <h2 className="text-3xl font-bold">Nothing like that in here</h2>
          <p className="mt-2 max-w-[46ch] text-muted">
            Try a broader word, like “lamp” or “speaker”, or look through all rooms.
          </p>
          <Link href="/shop" scroll={false} className="btn btn-solid mt-5">
            Show all rooms
          </Link>
        </div>
      )}

      <Pagination
        current={current}
        count={pageCount}
        href={(page) => filterHref(filters, { page })}
        onNavigate={() => top.current?.scrollIntoView()}
      />
    </section>
  );
}

function Choice({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="door select-arrow h-11 border border-edge bg-page pl-4 font-medium hover:bg-glow max-sm:w-[calc(50%-0.25rem)]"
    >
      {children}
    </select>
  );
}
