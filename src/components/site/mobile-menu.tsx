"use client";

import Link from "next/link";
import { MiniPlan } from "@/components/plan/mini-plan";
import { Sheet } from "@/components/ui/sheet";
import { moreLinks, roomHref } from "@/data/rooms";
import { useAccountLink } from "@/lib/account";
import { usePanel } from "@/lib/store";

export function MobileMenu() {
  const { open, close } = usePanel("menu");
  const extras = [useAccountLink(), { name: "Saved", href: "/wishlist" }, { name: "Shipping and returns", href: "/help/shipping" }];
  return (
    <Sheet open={open} onClose={close} side="right" title="Where to?">
      <nav aria-label="Menu" className="overflow-y-auto px-6 pb-8 pt-6">
        <MiniPlan href={roomHref} />
        <ul className="mt-7">
          {moreLinks.map(({ name, href }) => (
            <li key={href}>
              <Link href={href} className="block py-2 text-2xl font-bold tracking-[-0.02em] hover:bg-glow">
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="mt-5 border-t border-line pt-4">
          {extras.map(({ name, href }) => (
            <li key={href}>
              <Link href={href} className="block py-2.5 hover:bg-glow">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Sheet>
  );
}
