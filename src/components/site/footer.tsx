import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { moreLinks, roomHref, rooms } from "@/data/rooms";

const columns = [
  { title: "Rooms", links: rooms.map(({ id, name }) => ({ name, href: roomHref(id) })) },
  { title: "Shop", links: moreLinks },
  {
    title: "Help",
    links: [
      { name: "Shipping", href: "/help/shipping" },
      { name: "Returns", href: "/help/returns" },
      { name: "Common questions", href: "/help/faq" },
      { name: "Write to us", href: "/contact" },
    ],
  },
  {
    title: "Antre",
    links: [
      { name: "How we choose", href: "/about" },
      { name: "Repairs and packaging", href: "/sustainability" },
      { name: "Jobs", href: "/careers" },
    ],
  },
];

const legal = [
  { name: "Terms", href: "/legal/terms" },
  { name: "Privacy", href: "/legal/privacy" },
  { name: "Cookies", href: "/legal/cookies" },
];

export function Footer() {
  return (
    <footer className="mt-20 bg-wall text-white max-lg:pb-20 lg:mt-28">
      <div className="shell grid gap-12 pb-10 pt-14 lg:grid-cols-[1fr_2.2fr] lg:gap-16 lg:pt-20">
        <div>
          <Logo className="text-5xl lg:text-6xl" />
          <p className="mt-6 max-w-[34ch] text-white/80">
            “Antre” is Turkish for the small hall behind the front door. Everything in the shop starts from there.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-4">
          {columns.map(({ title, links }) => (
            <div key={title}>
              <h2 className="text-lg font-bold">{title}</h2>
              <ul className="mt-2">
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link href={href} className="inline-block py-1 text-white/80 hover:text-lamp pointer-coarse:py-2">
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-2 pb-8 text-sm text-white/80">
        <p>© 2027 Antre. A demo shop: nothing here is really for sale.</p>
        <ul className="flex gap-x-6">
          {legal.map(({ name, href }) => (
            <li key={href}>
              <Link href={href} className="inline-block py-1 hover:text-lamp">
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
