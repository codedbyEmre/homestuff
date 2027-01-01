import type { Product } from "@/lib/catalog";
import { cx, formatTag } from "@/lib/format";

export function Price({
  product,
  className,
}: {
  product: Pick<Product, "price" | "compareAt">;
  className?: string;
}) {
  return (
    <p className={cx("flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      <span className={cx(product.compareAt !== null && "bg-lamp px-1.5 font-semibold")}>
        {product.compareAt && <span className="sr-only">Now </span>}
        {formatTag(product.price)}
      </span>
      {product.compareAt && (
        <s className="text-[0.9em] text-muted">
          <span className="sr-only">Was </span>
          {formatTag(product.compareAt)}
        </s>
      )}
    </p>
  );
}

export const percentOff = ({ price, compareAt }: Pick<Product, "price" | "compareAt">) =>
  compareAt ? Math.round((1 - price / compareAt) * 100) : 0;
