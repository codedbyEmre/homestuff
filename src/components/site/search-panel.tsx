"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CatalogNotice } from "@/components/shop/catalog-notice";
import { Photo } from "@/components/ui/photo";
import { Sheet } from "@/components/ui/sheet";
import { categoryName, searchProducts } from "@/lib/catalog";
import { useCatalog } from "@/lib/catalog-client";
import { formatPrice, plural } from "@/lib/format";
import { usePanel } from "@/lib/store";

const popular = ["headphones", "lamp", "charger", "glass jars", "camera", "keyboard"];

export function SearchPanel() {
  const { open, close } = usePanel("search");
  const [query, setQuery] = useState("");
  const router = useRouter();
  const { catalog, status } = useCatalog(open);
  const text = query.trim();
  const results = text && catalog ? searchProducts(catalog, text) : [];

  return (
    <Sheet open={open} onClose={close} side="top" title="Search products">
      <form
        role="search"
        className="flex items-center gap-3 border-b border-line py-2.5 pl-5 pr-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text) return;
          close();
          router.push(`/shop?q=${encodeURIComponent(text)}`);
        }}
      >
        <Search className="size-5 shrink-0 text-muted" aria-hidden="true" />
        <input
          data-autofocus
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="What are you looking for?"
          aria-label="Search products"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-lg outline-none placeholder:text-[#767b71] [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="button" className="icon-btn" onClick={close} aria-label="Close search">
          <X className="size-5" aria-hidden="true" />
        </button>
      </form>
      <div className="overflow-y-auto p-5">
        <p className="sr-only" role="status">
          {text && catalog && plural(results.length, "result")}
        </p>
        {!text && (
          <>
            <h3 className="text-sm font-semibold text-muted">Popular searches</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {popular.map((term) => (
                <li key={term}>
                  <button
                    type="button"
                    onClick={() => setQuery(term)}
                    className="rounded-full bg-leaf-soft px-4 py-2 text-[0.9375rem] font-medium hover:bg-leaf"
                  >
                    {term}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {text && !catalog && <CatalogNotice status={status} />}
        {text && catalog && results.length === 0 && (
          <p className="py-6 text-center text-muted">
            Nothing matches “{text}”. Check the spelling or try a broader word, like “lamp”.
          </p>
        )}
        {catalog && results.length > 0 && (
          <>
            <ul className="-mx-2">
              {results.slice(0, 6).map((product) => (
                <li key={product.slug}>
                  <Link
                    href={`/products/${product.slug}`}
                    className="flex items-center gap-4 rounded-2xl p-2 hover:bg-leaf-soft"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-stone">
                      <Photo name={product.photo} focus={product.focus} zoom={product.zoom} ratio="1:1" alt="" sizes="56px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{product.name}</span>
                      <span className="block text-sm text-muted">{categoryName(catalog.categories, product.category)}</span>
                    </span>
                    <span className="pr-2 font-semibold">{formatPrice(product.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {results.length > 6 && (
              <Link href={`/shop?q=${encodeURIComponent(text)}`} className="btn btn-line mt-3 w-full">
                Show all {results.length} results
              </Link>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
