"use client";

import { Heart, Package, User } from "lucide-react";
import Link from "next/link";
import { Sheet } from "@/components/ui/sheet";
import { useAccountLink } from "@/lib/account";
import type { Category } from "@/lib/catalog";
import { usePanel } from "@/lib/store";
import { navLinks } from "./nav";

export function MobileMenu({ categories }: { categories: Category[] }) {
  const { open, close } = usePanel("menu");
  const extras = [
    { name: "Wishlist", href: "/wishlist", icon: Heart },
    { ...useAccountLink(), icon: User },
    { name: "Shipping and returns", href: "/help/shipping", icon: Package },
  ];
  return (
    <Sheet open={open} onClose={close} side="right" title="Menu">
      <div className="overflow-y-auto px-3 pb-8 pt-4">
        <nav aria-label="Mobile">
          <ul>
            {navLinks.map(({ name, href }) => (
              <li key={href}>
                <Link href={href} className="block rounded-2xl px-3 py-2.5 text-xl font-semibold hover:bg-leaf-soft">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <h3 className="mt-6 px-3 text-sm font-semibold text-muted">Categories</h3>
          <ul className="mt-1">
            {categories.map(({ id, name }) => (
              <li key={id}>
                <Link href={`/shop?category=${id}`} className="block rounded-2xl px-3 py-2.5 hover:bg-leaf-soft">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-5 border-t border-line pt-4">
            {extras.map(({ name, href, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-leaf-soft">
                  <Icon className="size-5 text-forest" aria-hidden="true" />
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Sheet>
  );
}
