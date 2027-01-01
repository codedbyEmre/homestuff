import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Photo } from "@/components/ui/photo";
import { roomHref, rooms, TALL, WIDE, type Box } from "@/data/rooms";
import { plural } from "@/lib/format";
import { TallWalls, WideWalls } from "./walls";

const share = (value: number, whole: number) => `${((value / whole) * 100).toFixed(3)}%`;

const place = ([x, y, w, h]: Box, [width, height]: readonly [number, number], prefix = "") => ({
  [`--${prefix}x`]: share(x, width),
  [`--${prefix}y`]: share(y, height),
  [`--${prefix}w`]: share(w, width),
  [`--${prefix}h`]: share(h, height),
});

/**
 * The way into the shop: a flat seen from above, with a door to every category. Wide screens put the children into
 * the hall. Smaller ones get an upright plan, with the children before it.
 */
export function FloorPlan({ counts, children }: { counts: Record<string, number>; children: ReactNode }) {
  return (
    <div className="plan plan-wide relative grid gap-7 md:grid-cols-2 md:items-center lg:block">
      <div className="lg:absolute lg:left-[42.6%] lg:top-[40.5%] lg:z-10 lg:w-[31%]">{children}</div>
      <nav aria-label="Rooms" className="relative aspect-[360/430] lg:aspect-[1200/620]">
        {rooms.map(({ id, name, tall, wide, photo, focus }) => (
          <Link
            key={id}
            href={roomHref(id)}
            data-room={id}
            className={`plan-room group absolute block focus-visible:outline-none ${photo ? "overflow-hidden" : "lg:hidden"}`}
            style={{ ...place(tall, TALL), ...place(wide, WIDE, "w") } as CSSProperties}
          >
            {photo && (
              <Photo name={photo} focus={focus} alt="" eager sizes="(min-width: 64rem) 36vw, (min-width: 48rem) 30vw, 62vw" />
            )}
            <span
              className={
                photo
                  ? "door absolute bottom-3 left-3 z-10 bg-page px-2.5 py-1 font-semibold leading-snug group-hover:bg-lamp group-focus-visible:bg-lamp group-focus-visible:outline-2 group-focus-visible:outline-wall lg:bottom-auto lg:left-6 lg:top-6 lg:px-3.5 lg:py-1.5 lg:text-lg"
                  : "absolute left-[20%] top-1/2 -translate-y-1/2 font-semibold underline-offset-4 group-hover:underline group-focus-visible:outline-2"
              }
            >
              {name}
              <span className="ml-2 font-normal text-muted group-hover:text-ink max-lg:sr-only">
                {plural(counts[id] ?? 0, "thing")}
              </span>
            </span>
          </Link>
        ))}
        <TallWalls className="pointer-events-none absolute inset-0 size-full lg:hidden" />
        <WideWalls className="pointer-events-none absolute inset-0 size-full max-lg:hidden" />
      </nav>
    </div>
  );
}

/** The same flat at night, for the sign-in page. Only decoration, so screen readers skip it. */
export function NightPlan({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative aspect-[1200/620] ${className ?? ""}`}>
      {rooms.map(
        ({ id, wide, photo, focus }, index) =>
          photo && (
            <div
              key={id}
              className="plan-room absolute overflow-hidden"
              style={{ ...place(wide, WIDE), "--turn": index } as CSSProperties}
            >
              <Photo name={photo} focus={focus} alt="" eager sizes="(min-width: 64rem) 20vw, 36vw" className="room-light" />
            </div>
          ),
      )}
      <WideWalls shut className="absolute inset-0 size-full" />
      <span className="absolute left-[46%] top-[56%] text-[clamp(1.5rem,4.2vw,3.75rem)] font-bold leading-none tracking-[-0.035em]">
        antre
      </span>
    </div>
  );
}
