import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { percentOff, Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import type { Product } from "@/lib/catalog";
import { AddToCartButton, BuyNowButton, WishButton } from "./buy-buttons";

export function ProductCard({ product, eager }: { product: Product; eager?: boolean }) {
  const off = percentOff(product);
  const label = off ? `${off}% off` : product.badge;
  return (
    <article className="@container relative flex h-full flex-col rounded-card bg-card">
      <div className="relative aspect-square overflow-hidden rounded-card bg-stone sm:aspect-7/5">
        <Photo
          name={product.photo}
          focus={product.focus}
          zoom={product.zoom}
          ratio="6:5"
          alt=""
          eager={eager}
          sizes="(min-width: 1280px) 330px, (min-width: 1024px) 24vw, (min-width: 640px) 45vw, 48vw"
        />
        {label && (
          <span className="absolute left-2 top-2 rounded-full bg-leaf px-2.5 py-1.5 text-xs font-semibold sm:left-3 sm:top-3 sm:px-3">
            {label}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-3.5 pb-4 pt-3 @[15rem]:px-4">
        <h3 className="text-[0.9375rem] font-bold leading-snug tracking-[-0.012em] @[15rem]:text-base">
          <Link
            href={`/products/${product.slug}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-forest"
          >
            {product.name}
          </Link>
        </h3>
        <Rating value={product.rating} reviews={product.reviews} className="mt-1" />
        <Price product={product} className="mt-1 text-lg" />
        <div className="relative mt-auto flex gap-2 pt-3">
          <AddToCartButton product={product} className="btn-line btn-sm flex-1 px-2" />
          <BuyNowButton product={product} className="btn-sm hidden flex-1 px-2 @[13.5rem]:inline-flex" />
        </div>
      </div>
      <WishButton product={product} className="absolute right-2 top-2 size-10 bg-white/75 hover:bg-white pointer-coarse:size-11" />
    </article>
  );
}
