import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { Price } from "@/components/ui/price";
import type { Product } from "@/lib/catalog";
import { AddIconButton } from "./buy-buttons";

export function ProductCard({ product, eager }: { product: Product; eager?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-4/5 overflow-hidden bg-plaster">
        <Photo
          name={product.photo}
          focus={product.focus}
          zoom={product.zoom}
          ratio="4:5"
          alt=""
          eager={eager}
          sizes="(min-width: 1376px) 310px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, 47vw"
        />
        {product.isNew && (
          <span className="absolute bottom-0 left-0 bg-page px-2.5 pb-1 pt-1.5 text-sm font-semibold">Just in</span>
        )}
      </div>
      <div className="flex flex-1 items-start justify-between gap-2 pt-2.5">
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug tracking-normal">
            <Link
              href={`/products/${product.slug}`}
              className="underline-offset-4 after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-wall group-hover:underline"
            >
              {product.name}
            </Link>
          </h3>
          <Price product={product} className="mt-0.5" />
        </div>
        <AddIconButton product={product} />
      </div>
    </article>
  );
}

export function ProductGrid({ products, className }: { products: Product[]; className?: string }) {
  return (
    <ul className={className ?? "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4"}>
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
