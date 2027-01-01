import Link from "next/link";
import { rooms, WIDE } from "@/data/rooms";
import { cx } from "@/lib/format";

const WALL = 16;

/** The flat without furniture: shows which room something belongs to, and can be used to walk to another one. */
export function MiniPlan({
  lit,
  href,
  className,
}: {
  /** The room with the light on. */
  lit?: string;
  /** Makes every room a link. Without it the plan is only a picture, and screen readers skip it. */
  href?: (room: string) => string;
  className?: string;
}) {
  const [width, height] = WIDE;
  return (
    <div className={cx("relative aspect-[1200/620]", className)} aria-hidden={href ? undefined : true}>
      <svg viewBox={`0 0 ${width} ${height}`} className="size-full" aria-hidden="true">
        {rooms.map(({ id, wide: [x, y, w, h] }) => (
          <rect key={id} x={x} y={y} width={w} height={h} fill={id === lit ? "var(--color-lamp)" : "var(--color-page)"} />
        ))}
        <path
          d="M960 612H8V8H1192V220M430 8V305M430 375V530M430 600V612M430 220H440M510 220H880M950 220H1200M830 8V220M960 220V350M960 480V612M8 380H430"
          fill="none"
          stroke="var(--color-wall)"
          strokeWidth={WALL}
        />
        <path d="M960 612H1194V220" fill="none" stroke="var(--color-wall)" strokeWidth="5" />
        {/* The front door. */}
        <path d="M790 600H890V622H790Z" fill={lit === "hall" ? "var(--color-lamp)" : "var(--color-page)"} />
      </svg>
      {href && (
        <ul>
          {rooms.map(({ id, name, wide: [x, y, w, h] }) => (
            <li key={id}>
              <Link
                href={href(id)}
                scroll={false}
                aria-current={id === lit ? "true" : undefined}
                className={cx(
                  "absolute m-[1.2%] grid place-items-center text-center text-sm leading-tight",
                  id === lit ? "font-bold" : "font-medium hover:bg-glow",
                )}
                style={{
                  left: `${(x / width) * 100}%`,
                  top: `${(y / height) * 100}%`,
                  width: `${(w / width) * 100 - 2.4}%`,
                  height: `${(h / height) * 100 - 4.6}%`,
                }}
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
