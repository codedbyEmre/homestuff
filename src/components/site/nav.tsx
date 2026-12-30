"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/lib/format";

export const navLinks = [
  { name: "Home", href: "/", match: ["/"] },
  { name: "Shop", href: "/shop", match: ["/shop", "/products"] },
  { name: "Collections", href: "/collections", match: ["/collections"] },
  { name: "Deals", href: "/deals", match: ["/deals"] },
  { name: "Blog", href: "/blog", match: ["/blog"] },
];

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-1 xl:gap-2">
      {navLinks.map(({ name, href, match }) => {
        const active =
          pathname !== null &&
          match.some((path) => pathname === path || (path !== "/" && pathname.startsWith(`${path}/`)));
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "block rounded-full px-4 py-2 text-[0.9375rem] font-medium transition-colors",
                active ? "bg-leaf" : "hover:bg-leaf-soft",
              )}
            >
              {name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveNav() {
  return <NavList pathname={usePathname()} />;
}

export function Nav() {
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <Suspense fallback={<NavList pathname={null} />}>
        <ActiveNav />
      </Suspense>
    </nav>
  );
}
