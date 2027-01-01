"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { roomHref, rooms } from "@/data/rooms";
import { cx } from "@/lib/format";

function NavList({ room }: { room: string | null }) {
  return (
    <ul className="flex h-full items-stretch">
      {rooms.map(({ id, name }) => (
        <li key={id} className="flex">
          <Link
            href={roomHref(id)}
            aria-current={room === id ? "page" : undefined}
            className={cx(
              "relative flex items-center px-3.5 font-medium xl:px-5",
              // Reaches over the wall below.
              room === id ? "-mb-1.5 bg-lamp pb-1.5" : "hover:bg-glow",
            )}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ActiveNav() {
  const inShop = usePathname() === "/shop";
  const room = useSearchParams().get("room");
  return <NavList room={inShop ? room : null} />;
}

export function Nav() {
  return (
    <nav aria-label="Rooms" className="hidden lg:block">
      <Suspense fallback={<NavList room={null} />}>
        <ActiveNav />
      </Suspense>
    </nav>
  );
}
