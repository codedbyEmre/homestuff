import { Photo } from "@/components/ui/photo";
import type { ProductDetails } from "@/lib/catalog";
import { cx } from "@/lib/format";
import type { Crop, PhotoId } from "@/lib/photo";

type View = { name: PhotoId; label: string } & Crop;

/** The main photo first, then the others. A close-up joins them, so that two or more hang side by side. */
function buildViews(product: ProductDetails): View[] {
  const { photo, focus, morePhotos } = product;
  const zoom = product.zoom ?? 1;
  const front = { name: photo, focus, zoom, label: "front" };
  if (morePhotos.length === 0) return [front];
  return [
    front,
    ...morePhotos.map((name) => ({ name, label: "another angle" })),
    { name: photo, focus, zoom: zoom * 1.9, label: "close-up" },
  ];
}

/** Every photo at once, hung like pictures on a wall. Phones swipe through them. */
export function Gallery({ product }: { product: ProductDetails }) {
  const views = buildViews(product);
  return (
    <ul
      aria-label={`Photos of ${product.name}`}
      className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto max-lg:-mx-4 max-lg:px-4 max-lg:[scroll-padding-inline:1rem] lg:grid lg:grid-cols-6 lg:gap-4"
    >
      {views.map(({ name, label, focus, zoom }, index) => (
        <li
          key={index}
          className={cx(
            "relative aspect-4/5 shrink-0 snap-start bg-plaster lg:w-auto",
            views.length > 1 ? "w-[86%]" : "w-full",
            index === 0 ? "lg:col-span-6 lg:aspect-5/4" : "lg:col-span-3 lg:aspect-square",
          )}
        >
          <Photo
            name={name}
            focus={focus}
            zoom={zoom}
            ratio={index === 0 ? "1:1" : "4:5"}
            alt={`${product.name}, ${label}`}
            sizes={index === 0 ? "(min-width: 1376px) 800px, (min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 29vw, 86vw"}
            eager={index === 0}
          />
        </li>
      ))}
    </ul>
  );
}
