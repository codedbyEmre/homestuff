"use client";

import { useState } from "react";
import { Photo } from "@/components/ui/photo";
import type { ProductDetails } from "@/lib/catalog";
import { cx } from "@/lib/format";
import type { Crop, PhotoId } from "@/lib/photo";

type View = { name: PhotoId; label: string } & Crop;

/** Full photo first, then other photos of the product, then a close-up. */
function buildViews(product: ProductDetails): View[] {
  const { photo, focus, morePhotos } = product;
  const zoom = product.zoom ?? 1;
  return [
    { name: photo, focus, zoom, label: "front" },
    ...morePhotos.map((name) => ({ name, label: "another angle" })),
    { name: photo, focus, zoom: zoom * 1.9, label: "close-up" },
  ];
}

export function Gallery({ product }: { product: ProductDetails }) {
  const views = buildViews(product);
  const [index, setIndex] = useState(0);
  const view = views[index];
  return (
    <div className="lg:sticky lg:top-24">
      <div className="relative aspect-square overflow-hidden rounded-panel bg-stone sm:aspect-6/5">
        <Photo
          key={index}
          name={view.name}
          focus={view.focus}
          zoom={view.zoom}
          ratio="6:5"
          alt={`${product.name}, ${view.label}`}
          sizes="(min-width: 1376px) 740px, (min-width: 1024px) 55vw, 100vw"
          eager
        />
      </div>
      <ul className="mt-3 flex gap-3">
        {views.map((item, position) => (
          <li key={position}>
            <button
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Show ${item.label}`}
              aria-pressed={position === index}
              className={cx(
                "relative block h-20 w-24 overflow-hidden rounded-2xl bg-stone",
                position === index ? "ring-2 ring-forest ring-offset-2 ring-offset-paper" : "opacity-80 hover:opacity-100",
              )}
            >
              <Photo name={item.name} focus={item.focus} zoom={item.zoom} ratio="6:5" alt="" sizes="96px" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
