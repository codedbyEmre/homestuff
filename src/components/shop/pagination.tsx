import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { pageList } from "@/lib/catalog";
import { cx } from "@/lib/format";

type Props = {
  current: number;
  count: number;
  href: (page: number) => string;
  onNavigate?: () => void;
};

export function Pagination({ current, count, href, onNavigate }: Props) {
  if (count < 2) return null;
  const step = (page: number, enabled: boolean, name: string) => {
    const content = (
      <>
        {name === "Previous" && <ArrowLeft className="size-4" aria-hidden="true" />}
        <span className="max-sm:sr-only">{name}</span>
        {name === "Next" && <ArrowRight className="size-4" aria-hidden="true" />}
      </>
    );
    const style = "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[0.9375rem] font-medium";
    return enabled ? (
      <Link href={href(page)} scroll={false} onClick={onNavigate} className={cx(style, "hover:bg-leaf-soft")}>
        {content}
      </Link>
    ) : (
      <span aria-disabled="true" className={cx(style, "text-muted opacity-50")}>
        {content}
      </span>
    );
  };

  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between">
      {step(current - 1, current > 1, "Previous")}
      <ul className="flex items-center gap-0.5 sm:gap-1.5">
        {pageList(current, count).map((page, index) =>
          page === "gap" ? (
            <li key={`gap-${index}`} className="w-6 text-center text-muted" aria-hidden="true">
              …
            </li>
          ) : (
            <li key={page}>
              <Link
                href={href(page)}
                scroll={false}
                onClick={onNavigate}
                aria-label={`Page ${page}`}
                aria-current={page === current ? "page" : undefined}
                className={cx(
                  "grid h-10 min-w-10 place-items-center rounded-xl font-semibold tabular-nums",
                  page === current ? "bg-leaf" : "hover:bg-leaf-soft",
                )}
              >
                {page}
              </Link>
            </li>
          ),
        )}
      </ul>
      {step(current + 1, current < count, "Next")}
    </nav>
  );
}
