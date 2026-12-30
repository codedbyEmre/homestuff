import { Star } from "lucide-react";
import { cx, formatCount } from "@/lib/format";

export function Rating({
  value,
  reviews,
  className,
}: {
  value: number;
  reviews: number;
  className?: string;
}) {
  return (
    <p className={cx("flex items-center gap-1.5 text-[0.8125rem] text-muted", className)}>
      <Star className="size-3.5 fill-star text-star" aria-hidden="true" />
      <span className="font-semibold text-ink">
        {value.toFixed(1)}
        <span className="sr-only"> out of 5</span>
      </span>
      <span>({formatCount(reviews)} Reviews)</span>
    </p>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx("inline-flex gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((step) => (
        <Star
          key={step}
          aria-hidden="true"
          className={cx("size-4", value >= step - 0.25 ? "fill-star text-star" : "fill-stone text-stone")}
        />
      ))}
    </span>
  );
}
