import { Star } from "lucide-react";
import { Stars } from "@/components/ui/rating";
import { reviewsByCategory } from "@/data/reviews";
import type { Product } from "@/lib/catalog";

/** Share of 5, 4, 3, 2 and 1 star reviews that averages out to each rating. */
const spread: Record<string, number[]> = {
  "4.9": [91, 8, 1, 0, 0],
  "4.8": [84, 13, 2, 1, 0],
  "4.7": [78, 16, 4, 2, 0],
  "4.6": [72, 19, 6, 2, 1],
  "4.5": [66, 22, 9, 2, 1],
  "4.4": [60, 26, 9, 4, 1],
};

export function Reviews({ product }: { product: Product }) {
  const shares = spread[product.rating.toFixed(1)];
  return (
    <section aria-labelledby="reviews-title" className="grid gap-8 lg:grid-cols-[20rem_1fr] lg:gap-14">
      <div>
        <h2 id="reviews-title" className="text-2xl font-bold">
          Reviews
        </h2>
        <div className="mt-4 flex items-center gap-4">
          <span className="text-5xl font-bold tracking-[-0.03em]">{product.rating.toFixed(1)}</span>
          <div>
            <Stars value={product.rating} />
            <p className="text-sm text-muted">{product.reviews.toLocaleString("en-US")} reviews</p>
          </div>
        </div>
        <ul className="mt-5 grid gap-2">
          {shares?.map((share, index) => (
            <li key={index} className="flex items-center gap-3 text-sm">
              <span className="flex w-7 items-center gap-1 font-medium">
                {5 - index}
                <Star className="size-3.5 fill-star text-star" aria-hidden="true" />
                <span className="sr-only">stars</span>
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone" aria-hidden="true">
                <span className="block h-full rounded-full bg-star" style={{ width: `${share}%` }} />
              </span>
              <span className="w-9 text-right tabular-nums text-muted">{share}%</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="divide-y divide-line">
        {(reviewsByCategory[product.category] ?? []).map((review) => (
          <li key={review.author} className="py-6 first:pt-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars value={review.rating} />
              <h3 className="font-bold">{review.title}</h3>
            </div>
            <p className="mt-2 max-w-[68ch] leading-relaxed">{review.body}</p>
            <p className="mt-2 text-sm text-muted">
              {review.author} on {review.date}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
