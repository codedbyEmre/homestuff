import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { socials } from "@/components/ui/social-icons";

const columns = [
  {
    title: "Shop",
    links: [
      { name: "All Products", href: "/shop" },
      { name: "New Arrivals", href: "/shop?tag=new" },
      { name: "Best Sellers", href: "/shop?tag=best" },
      { name: "Deals", href: "/deals" },
    ],
  },
  {
    title: "Help",
    links: [
      { name: "Shipping", href: "/help/shipping" },
      { name: "Returns", href: "/help/returns" },
      { name: "FAQ", href: "/help/faq" },
      { name: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "About",
    links: [
      { name: "Our Story", href: "/about" },
      { name: "Blog", href: "/blog" },
      { name: "Sustainability", href: "/sustainability" },
      { name: "Careers", href: "/careers" },
    ],
  },
];

const legal = [
  { name: "Terms of Service", href: "/legal/terms" },
  { name: "Privacy Policy", href: "/legal/privacy" },
  { name: "Cookies", href: "/legal/cookies" },
];

export function Footer() {
  return (
    <footer className="shell mt-10 pb-6 max-lg:pb-10">
      <div className="grid gap-10 pb-9 pt-2 sm:grid-cols-2 lg:grid-cols-[1.35fr_2.3fr_1fr] lg:gap-0">
        <div className="lg:border-r lg:border-line">
          <Logo />
          <p className="mt-3 max-w-[24ch] text-muted">Smart products for a more comfortable home.</p>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-4 gap-y-8 max-lg:order-last min-[22.5rem]:grid-cols-3 sm:col-span-2 sm:gap-8 lg:col-span-1 lg:border-r lg:border-line lg:px-12"
        >
          {columns.map(({ title, links }) => (
            <div key={title}>
              <h2 className="font-bold">{title}</h2>
              <ul className="mt-2">
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-block py-1 text-[0.9375rem] text-muted hover:text-forest hover:underline pointer-coarse:py-2"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="lg:pl-12">
          <h2 className="font-bold">Follow Us</h2>
          <ul className="mt-3 flex gap-3">
            {socials.map(({ name, href, icon }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={name}
                  className="grid size-11 place-items-center rounded-full bg-forest text-white transition-colors hover:bg-forest-deep"
                >
                  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                    {icon}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-t border-line pt-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 HomeStuff. All Rights Reserved.</p>
        <ul className="flex flex-wrap gap-x-8 gap-y-1">
          {legal.map(({ name, href }) => (
            <li key={href}>
              <Link href={href} className="inline-block py-1 hover:text-forest hover:underline">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
