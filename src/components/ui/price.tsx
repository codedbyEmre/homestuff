import type { Product } from "@/lib/catalog";
import { cx, formatPrice } from "@/lib/format";

export function Price({
  product,
  className,
}: {
  product: Pick<Product, "price" | "compareAt">;
  className?: string;
}) {
  return (
    <p className={cx("flex flex-wrap items-baseline gap-x-2 font-bold", className)}>
      <span>
        {product.compareAt && <span className="sr-only">Now </span>}
        {formatPrice(product.price)}
      </span>
      {product.compareAt && (
        <s className="text-[0.75em] font-normal text-muted">
          <span className="sr-only">Was </span>
          {formatPrice(product.compareAt)}
        </s>
      )}
    </p>
  );
}

export const percentOff = ({ price, compareAt }: Pick<Product, "price" | "compareAt">) =>
  compareAt ? Math.round((1 - price / compareAt) * 100) : 0;
