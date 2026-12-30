import {
  Archive,
  Headphones,
  House,
  LayoutGrid,
  Monitor,
  Percent,
  Router,
  Smartphone,
  Star,
  Tag,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { filterHref, priceBands, ratingSteps, tags, type Category, type Filters, type TagId } from "@/lib/catalog";
import { cx } from "@/lib/format";

/** A category without an icon here gets a general one. */
const categoryIcons: Record<string, LucideIcon | undefined> = {
  "home-living": House,
  electronics: Monitor,
  "phone-accessories": Smartphone,
  "audio-music": Headphones,
  "smart-home": Router,
  "storage-organization": Archive,
};

const tagIcons: Record<TagId, LucideIcon> = { new: Tag, best: Star, sale: Percent };

type Props = { path: string; filters: Filters };
type CategoryProps = Props & { categories: Category[] };

function Row({
  href,
  active,
  icon: Icon,
  count,
  children,
}: {
  href: string;
  active: boolean;
  icon?: LucideIcon;
  count?: number;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={cx(
          "flex min-h-11 items-center gap-3.5 rounded-xl px-3 text-[0.9375rem] font-medium leading-tight transition-colors",
          active ? "bg-leaf" : "hover:bg-leaf-soft",
        )}
      >
        {Icon && <Icon className="size-5 shrink-0" strokeWidth={1.7} aria-hidden="true" />}
        <span className="flex-1">{children}</span>
        {count !== undefined && (
          <span className="rounded-full bg-forest px-2.5 py-0.5 text-xs font-bold text-white">
            {count}
          </span>
        )}
      </Link>
    </li>
  );
}

/** Categories and tags. Choosing the active one again clears it. The count belongs to the active category. */
export function CategoryList({ path, filters, categories, count }: CategoryProps & { count?: number }) {
  const all = !filters.category && !filters.tag;
  return (
    <>
      <ul className="grid gap-0.5">
        <Row
          href={filterHref(path, filters, { category: undefined, tag: undefined })}
          active={all}
          icon={LayoutGrid}
          count={all ? count : undefined}
        >
          All Products
        </Row>
        {categories.map(({ id, name }) => {
          const active = filters.category === id;
          return (
            <Row
              key={id}
              href={filterHref(path, filters, { category: active ? undefined : id })}
              active={active}
              icon={categoryIcons[id] ?? Tag}
              count={active ? count : undefined}
            >
              {name}
            </Row>
          );
        })}
      </ul>
      <ul className="mt-4 grid gap-0.5 border-t border-line pt-4">
        {tags.map(({ id, name }) => (
          <Row
            key={id}
            href={filterHref(path, filters, { tag: filters.tag === id ? undefined : id })}
            active={filters.tag === id}
            icon={tagIcons[id]}
          >
            {name}
          </Row>
        ))}
      </ul>
    </>
  );
}

export function PriceAndRating({ path, filters }: Props) {
  const heading = "mb-1 px-3 font-bold";
  return (
    <div className="mt-4 grid gap-5 border-t border-line pt-5">
      <div>
        <h3 className={heading}>Price</h3>
        <ul className="grid gap-0.5">
          {priceBands.map(({ id, name }) => (
            <Row
              key={id}
              href={filterHref(path, filters, { price: filters.price === id ? undefined : id })}
              active={filters.price === id}
            >
              {name}
            </Row>
          ))}
        </ul>
      </div>
      <div>
        <h3 className={heading}>Rating</h3>
        <ul className="grid gap-0.5">
          {ratingSteps.map((step) => (
            <Row
              key={step}
              href={filterHref(path, filters, { rating: filters.rating === step ? undefined : step })}
              active={filters.rating === step}
            >
              {step.toFixed(1)} and up
            </Row>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Swipeable categories for phones and tablets, where the sidebar does not fit. */
export function CategoryChips({ path, filters, categories }: CategoryProps) {
  const chip = (active: boolean) =>
    cx(
      "inline-flex h-11 items-center whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-medium",
      active ? "bg-leaf" : "border border-line bg-panel",
    );
  return (
    <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-7 sm:px-7">
      <li>
        <Link
          href={filterHref(path, filters, { category: undefined, tag: undefined })}
          scroll={false}
          className={chip(!filters.category && !filters.tag)}
        >
          All
        </Link>
      </li>
      {categories.map(({ id, name }) => (
        <li key={id}>
          <Link
            href={filterHref(path, filters, { category: filters.category === id ? undefined : id })}
            scroll={false}
            aria-current={filters.category === id ? "true" : undefined}
            className={chip(filters.category === id)}
          >
            {name}
          </Link>
        </li>
      ))}
      {tags.map(({ id, name }) => (
        <li key={id}>
          <Link
            href={filterHref(path, filters, { tag: filters.tag === id ? undefined : id })}
            scroll={false}
            aria-current={filters.tag === id ? "true" : undefined}
            className={chip(filters.tag === id)}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
